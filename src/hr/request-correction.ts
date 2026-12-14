import { pool, transaction, type Db } from "./db";
import { ensure, segmentFraction, today, type Actor, type Day } from "./domain";
import { audit, ensureNoRequestOverlap, notify } from "./leave-service";
import { previewCorrectionBalances, setCorrectionCharge } from "./correction-balance";

type CorrectionSegment = "AM" | "PM" | "FULL";
interface CorrectionRow {
  employee_id: string;
  type_id: string;
  type_name: string;
  segment: string;
  version: number;
  start_date: string;
  snapshot: { days?: Day[]; counting?: string; [key: string]: unknown } | null;
  report_department: string | null;
  current_deduction: number;
  has_proof: boolean;
}

interface TargetType {
  id: string;
  name: string;
  half_day: boolean;
  full_day: boolean;
}
interface TargetRule extends TargetType {
  counting: string;
  version: number;
}

async function eligibleRequest(c: Db, actor: Actor, id: string, asOf: string) {
  if (!actor.employee_id || actor.must_change_password || !actor.roles.includes("ATASAN_1")) return null;
  const result = await c.query<CorrectionRow>(
    `SELECT r.*, t.name AS type_name, d.department_id AS report_department,
      COALESCE(latest.next_deduction, 0) AS current_deduction,
      EXISTS(SELECT 1 FROM hr_attachment a WHERE a.request_id = r.id) AS has_proof
     FROM hr_request r
     JOIN hr_leave_type t ON t.id = r.type_id
     JOIN hr_reporting_line line ON line.employee_id=r.employee_id AND line.manager_id=$2
     LEFT JOIN hr_request_day d ON d.request_id=r.id AND d.date=r.start_date
     LEFT JOIN LATERAL (
       SELECT x.next_deduction FROM hr_request_correction x
       WHERE x.request_id=r.id ORDER BY x.request_version DESC LIMIT 1
     ) latest ON true
     WHERE r.id=$1 AND r.assigned_approver=$2 AND r.employee_id<>$2
       AND r.source='PERSONAL' AND r.status='APPROVED' AND r.start_date=r.end_date AND r.start_date<=$4
       AND ((t.category='IZIN' AND r.segment IN ('H2','H4')) OR latest.next_deduction IS NOT NULL)
       AND EXISTS (SELECT 1 FROM hr_decision decision WHERE decision.request_id=r.id
         AND decision.actor_id=$3 AND decision.action='APPROVE')`, [id, actor.employee_id, actor.id, asOf]);
  return result.rows[0] ?? null;
}

// Workday and department are taken from the approved date, including when an employee
// has since changed departments or the live calendar has been revised.
function originalDay(r: CorrectionRow) {
  const saved = Array.isArray(r.snapshot?.days) ? r.snapshot.days.find(day => day.date === r.start_date) : undefined;
  const department = r.report_department ?? saved?.department;
  if (!department) return null;
  const isWorkday = saved?.workAmount !== undefined
    ? saved.workAmount > 0
    : Boolean(r.report_department || (saved?.amount && r.snapshot?.counting !== "CALENDAR"));
  return { date: String(r.start_date), department, isWorkday, reason: saved?.reason ?? "Hari kerja" };
}

async function targetRules(c: Db, isWorkday: boolean, hasProof: boolean, chosen?: string) {
  const rows = await c.query<TargetRule>(
    `SELECT id, name, counting, version,
      half_day AND max_days >= 0.5 AND (proof_after <= 0 OR proof_after >= 0.5 OR $2) AS half_day,
      full_day AND max_days >= 1 AND (proof_after <= 0 OR proof_after >= 1 OR $2) AS full_day
     FROM hr_leave_type
     WHERE active AND category='CUTI' AND deduction='FREE' AND (counting='CALENDAR' OR $1)
       AND ($3::text IS NULL OR id=$3)
     ORDER BY name,id` + (chosen ? " FOR SHARE" : ""), [isWorkday, hasProof, chosen ?? null]);
  return rows.rows.filter(rule => rule.half_day || rule.full_day);
}

export async function correctionOptions(actor: Actor, id: string) {
  const r = await eligibleRequest(pool, actor, id, today());
  if (!r) return null;
  const day = originalDay(r);
  if (!day) return null;
  const [rules, balances] = await Promise.all([
    targetRules(pool, day.isWorkday, r.has_proof),
    previewCorrectionBalances(pool, { requestId: id, employeeId: r.employee_id, date: day.date }),
  ]);
  return {
    types: rules.map(({ id, name, half_day, full_day }) => ({ id, name, half_day, full_day })),
    currentDeduction: Number(r.current_deduction), available: balances.available,
    availableAfter: { half: balances.half, full: balances.full },
  };
}

export async function correctRequest(
  actor: Actor, id: string, version: number, typeId: string,
  segment: CorrectionSegment, reason: string, expectedAvailableAfter?: number,
) {
  const note = reason.trim();
  ensure(note.length >= 3 && note.length <= 2000, "Isi alasan koreksi antara 3 dan 2.000 karakter.");
  ensure(segment === "AM" || segment === "PM" || segment === "FULL", "Durasi koreksi tidak valid.");
  ensure(actor.employee_id && !actor.must_change_password && actor.roles.includes("ATASAN_1"), "Koreksi memerlukan Atasan 1.");

  await transaction(async c => {
    // Same lock order as submitting, deciding and granting leave: employee before request.
    const owner = await c.query(
      `SELECT e.id FROM hr_employee e JOIN hr_request r ON r.employee_id=e.id
       WHERE r.id=$1 AND r.assigned_approver=$2 FOR UPDATE OF e`, [id, actor.employee_id]);
    ensure(owner.rowCount, "Permohonan ini tidak dapat Anda koreksi.");
    await c.query("SELECT id FROM hr_request WHERE id=$1 FOR UPDATE", [id]);
    const r = await eligibleRequest(c, actor, id, today());
    ensure(r, "Hanya Atasan 1 yang menyetujui izin jam bawahannya dapat mengoreksi izin pada tanggal kejadian atau sesudahnya.");
    ensure(r.version === version, "Permohonan sudah berubah. Muat ulang sebelum menyimpan koreksi.");
    ensure(r.type_id !== typeId || r.segment !== segment, "Pilih jenis atau durasi yang berbeda.");
    const original = originalDay(r);
    ensure(original, "Unit kerja pada tanggal izin belum tercatat. Periksa riwayat pengajuan.");
    const [rule] = await targetRules(c, original.isWorkday, r.has_proof, typeId);
    ensure(rule && (segment === "FULL" ? rule.full_day : rule.half_day),
      "Jenis atau durasi cuti tidak memenuhi aturan aktif untuk tanggal dan bukti pengajuan ini.");
    const amount = segmentFraction(segment);
    // Paid corrections report on the occurrence date, even for an explicitly allowed
    // calendar-day charge. Keep the original workday flag for a subsequent correction.
    const day: Day = { date: original.date, department: original.department, reason: original.reason,
      amount, workAmount: original.isWorkday ? amount : 0, reportAmount: amount };
    await ensureNoRequestOverlap(c, r.employee_id, day.date, day.date, segment, "CUTI", [day], id);
    const balanceInput = { requestId: id, employeeId: r.employee_id, date: day.date };
    if (expectedAvailableAfter !== undefined) {
      const balances = await previewCorrectionBalances(c, balanceInput);
      ensure(expectedAvailableAfter === (segment === "FULL" ? balances.full : balances.half),
        "Saldo berubah. Muat ulang untuk memeriksa dampak koreksi terbaru.");
    }
    await setCorrectionCharge(c, { ...balanceInput, actorId: actor.id, amount, reason: note });
    const newVersion = r.version + 1;
    await c.query(
      `INSERT INTO hr_request_correction(request_id,request_version,actor_id,reason,
          previous_type_id,previous_type_name,previous_segment,previous_deduction,
          next_type_id,next_type_name,next_segment,next_deduction)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [id, newVersion, actor.id, note, r.type_id, r.type_name, r.segment, r.current_deduction,
        rule.id, rule.name, segment, amount]);
    const { rows: allocations } = await c.query(
      "SELECT entitlement_id,amount FROM hr_allocation WHERE request_id=$1 ORDER BY entitlement_id", [id]);
    const snapshot = { ...r.snapshot, ruleVersion: rule.version, counting: rule.counting,
      days: [day], total: amount, allocations };
    await c.query(
      `UPDATE hr_request SET type_id=$2, segment=$3, fraction=$4, snapshot=$5::jsonb,
       version=$6, updated_at=now() WHERE id=$1`, [id, rule.id, segment, amount, JSON.stringify(snapshot), newVersion]);
    await c.query(
      `INSERT INTO hr_request_day(request_id,employee_id,date,department_id,fraction)
       VALUES($1,$2,$3,$4,$5) ON CONFLICT(request_id,date) DO UPDATE SET fraction=EXCLUDED.fraction`,
      [id, r.employee_id, day.date, day.department, amount]);
    await audit(c, actor.id, "REQUEST_CORRECTED", id, { requestVersion: newVersion,
      date: day.date, previousDeduction: r.current_deduction, nextDeduction: amount });
    const duration = segment === "FULL" ? "sehari penuh" : segment === "AM" ? "setengah hari pagi" : "setengah hari siang";
    const amountText = amount.toLocaleString("id-ID");
    await notify(c, r.employee_id,
      `Atasan 1 mengoreksi permohonan ${day.date} menjadi ${rule.name} (${duration}). Total potongan: ${amountText} hari. Buka rincian untuk melihat alasan dan riwayat.`, id);
  });
}
