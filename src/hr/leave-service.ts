import { outstandingCorrectionDebt, setCorrectionCharge, settleCorrectionDebt } from "./correction-balance";
import { randomUUID, createHash } from "node:crypto";
import { removeProof, writeProof } from "./proof-storage";
import { pool, type Db, transaction } from "./db";
import {
  allocate,
  canReview,
  dateRange,
  ensure,
  BusinessError,
  segmentsOverlap,
  segmentFraction,
  isHourly,
  reportedDayAmount,
  type Segment,
  today,
  type Actor,
  type Balance,
  type Day,
} from "./domain";
export interface LeaveInput {
  type: string;
  start: string;
  end: string;
  segment: Segment;
  reason: string;
}
const durationFlags: Record<Segment, string> = {
  FULL: "full_day", AM: "half_day", PM: "half_day", H2: "two_hours", H4: "four_hours",
};
export interface Preview {
  counting: string;
  days: Day[];
  total: number;
  allocations: { entitlement_id: string; amount: number }[];
  balances: Balance[];
  approver: string | null;
  ruleVersion: number;
  calendarVersions: Record<string, number>;
  requiresProof: boolean;
  fingerprint: string;
}
export async function audit(
  c: Db,
  actor: string | null,
  action: string,
  entity: string,
  detail: unknown = {},
) {
  await c.query(
    "INSERT INTO audit_log(id,modul,actor_id,action,entity_id,detail) VALUES($1,'hr',$2,$3,$4,$5)",
    [randomUUID(), actor, action, entity, JSON.stringify(detail)],
  );
}
export async function notify(
  c: Db,
  employee: string,
  message: string,
  request: string,
) {
  await c.query(
    "INSERT INTO notification(id,modul,user_id,message,link) SELECT $1,'hr',p.user_id,$2,'/hr/requests/' || $3::text FROM hr_employee e JOIN profile p ON p.id=e.profile_id WHERE e.id=$4",
    [randomUUID(), message, request, employee],
  );
}
export async function getBalances(c: Db, employee: string | null): Promise<Balance[]> {
  return (
    await c.query(
      "SELECT * FROM hr_balance WHERE employee_id=$1 ORDER BY year,bucket",
      [employee],
    )
  ).rows;
}
export async function ensureNoRequestOverlap(
  c: Db, employee: string, start: string, end: string, segment: Segment,
  category: string, days: Day[], exceptId: string | null = null,
) {
  const overlaps = (
    await c.query(
      `SELECT r.segment, r.source, r.snapshot, t.category, r.start_date, r.end_date FROM hr_request r
       JOIN hr_leave_type t ON t.id = r.type_id
       WHERE r.employee_id=$1 AND r.status IN ('PENDING','APPROVED','CANCEL_REQUESTED')
         AND r.start_date<=$3 AND r.end_date>=$2 AND ($4::uuid IS NULL OR r.id<>$4)`,
      [employee, start, end, exceptId],
    )
  ).rows;
  for (const r of overlaps) {
    const samePermitCategory = category === "IZIN" && r.category === "IZIN";
    if (!samePermitCategory && !segmentsOverlap(r.segment, segment)) continue;
    const existing: Day[] | undefined = r.snapshot?.days;
    // Some imported requests only retain their date range.
    const conflict = days.find(d => d.amount > 0 && (existing?.length
      ? existing.some(x => x.date === d.date && x.amount > 0)
      : r.start_date <= d.date && d.date <= r.end_date));
    if (conflict) {
      if (samePermitCategory) {
        throw new BusinessError(`Anda sudah memiliki pengajuan izin untuk tanggal ${conflict.date}. Periksa riwayat pengajuan Anda.`);
      }
      throw new BusinessError(`Tanggal ${conflict.date} sudah memiliki pengajuan aktif${r.source === "MANDATORY" ? " atau cuti wajib" : ""}.`);
    }
  }
}
export async function preview(
  c: Db,
  actor: Actor,
  input: LeaveInput,
  now = today(),
): Promise<Preview> {
  ensure(
    actor.employee_id && actor.roles.includes("KARYAWAN"),
    "Role karyawan diperlukan untuk mengajukan.",
  );
  const dates = dateRange(input.start, input.end);
  const rule = (
    await c.query("SELECT * FROM hr_leave_type WHERE id=$1 AND active", [
      input.type,
    ])
  ).rows[0];
  ensure(rule, "Jenis pengajuan belum diaktifkan.");
  ensure(
    rule[durationFlags[input.segment]] === true,
    "Durasi ini tidak diizinkan untuk jenis pengajuan yang dipilih.",
  );
  ensure(
    input.segment === "FULL" || input.start === input.end,
    "Durasi selain sehari penuh hanya dapat diajukan untuk satu tanggal.",
  );
  const earliest = new Date(Date.parse(now) - rule.backdate_days * 86400000)
    .toISOString()
    .slice(0, 10);
  ensure(
    input.start >= earliest,
    `Tanggal paling awal yang diizinkan: ${earliest}.`,
  );
  const emp = (
    await c.query("SELECT * FROM hr_employee WHERE id=$1", [actor.employee_id])
  ).rows[0];
  ensure(
    emp &&
      input.start >= emp.starts_on &&
      (!emp.ends_on || input.end <= emp.ends_on),
    "Tanggal berada di luar masa kerja.",
  );
  const assignments = (
    await c.query(
      "SELECT a.*,d.off_days FROM hr_assignment a JOIN hr_department d ON d.id=a.department_id WHERE employee_id=$1 ORDER BY effective_on",
      [actor.employee_id],
    )
  ).rows;
  const calendars = (
    await c.query("SELECT * FROM hr_calendar_year WHERE year=ANY($1::int[])", [
      [...new Set(dates.map((s) => Number(s.slice(0, 4))))],
    ])
  ).rows;
  const calendarVersions: Record<string, number> = {};
  for (const date of dates) {
    const y = date.slice(0, 4);
    const cal = calendars.find((c) => c.year === Number(y));
    ensure(cal?.verified, `Kalender ${y} belum diverifikasi admin.`);
    calendarVersions[y] = cal.version;
  }
  const holidays = (
    await c.query("SELECT * FROM hr_calendar_day WHERE date BETWEEN $1 AND $2", [
      input.start,
      input.end,
    ])
  ).rows;
  const fraction = segmentFraction(input.segment);
  const deducts = rule.deduction === "FREE" && !isHourly(input.segment);
  const days = dates.map((date) => {
    const assignment = assignments.filter((a) => a.effective_on <= date).at(-1);
    ensure(assignment, `Departemen untuk ${date} belum ditetapkan.`);
    const holiday = holidays.find(
      (h) =>
        h.date === date &&
        (!h.department_id || h.department_id === assignment.department_id),
    );
    const off = assignment.off_days.includes(new Date(date).getUTCDay());
    const reason = holiday?.name || (off ? "Libur mingguan" : "Hari kerja");
    const workAmount = !holiday && !off ? fraction : 0;
    return {
      date,
      department: assignment.department_id,
      workAmount,
      reportAmount: reportedDayAmount(workAmount, deducts),
      amount: rule.counting === "CALENDAR" ? fraction : workAmount,
      reason,
    };
  });
  const total = days.reduce((s, d) => s + d.amount, 0);
  ensure(total > 0, "Tidak ada hari efektif dalam rentang ini.");
  ensure(
    total <= Number(rule.max_days),
    `Batas jenis ini ${rule.max_days} hari per permohonan.`,
  );
  await ensureNoRequestOverlap(c, actor.employee_id, input.start, input.end, input.segment, rule.category, days);
  const balances = await getBalances(c, actor.employee_id);
  const debts = new Map<number, number>();
  if (deducts) {
    for (const year of new Set(days.map(d => Number(d.date.slice(0, 4))))) {
      debts.set(year, await outstandingCorrectionDebt(c, actor.employee_id, year));
    }
  }
  const allocations = deducts ? allocate(days, balances, now, debts) : [];
  const approver =
    (
      await c.query(
        "SELECT r.manager_id FROM hr_reporting_line r JOIN hr_account_directory m ON m.employee_id=r.manager_id WHERE r.employee_id=$1 AND m.active AND 'ATASAN_1'=ANY(m.roles)",
        [actor.employee_id],
      )
    ).rows[0]?.manager_id || null;
  if (!approver) {
    const hr = await c.query(
      "SELECT id FROM hr_account_directory WHERE employee_id IS NOT NULL AND 'HRD'=ANY(roles) AND active AND id<>$1",
      [actor.id],
    );
    ensure(hr.rowCount, "Atasan belum ditetapkan dan tidak ada HRD pengganti.");
  }
  const core = {
    counting: rule.counting,
    days,
    total,
    allocations,
    balances,
    approver,
    ruleVersion: rule.version,
    calendarVersions,
    requiresProof: rule.proof_after > 0 && total > Number(rule.proof_after),
  };
  const fingerprint = createHash("sha256")
    .update(JSON.stringify({ input, ...core }))
    .digest("hex");
  return { ...core, fingerprint };
}
export interface Proof {
  name: string;
  mime: string;
  buffer: Buffer;
}
export async function submit(
  actor: Actor,
  input: LeaveInput,
  key: string,
  expected: string,
  proof?: Proof,
) {
  let storedKey: string | undefined;
  try {
    return await transaction(async (c) => {
    await c.query("SELECT id FROM hr_employee WHERE id=$1 FOR UPDATE", [
      actor.employee_id,
    ]);
    const old = (
      await c.query(
        "SELECT id,employee_id FROM hr_request WHERE idempotency_key=$1",
        [key],
      )
    ).rows[0];
    if (old) {
      ensure(
        old.employee_id === actor.employee_id,
        "Kunci transaksi tidak valid.",
      );
      return old.id as string;
    }
    const result = await preview(c, actor, input);
    ensure(
      result.fingerprint === expected,
      "Saldo atau aturan berubah. Hitung ulang sebelum mengirim.",
    );
    ensure(
      !result.requiresProof || proof,
      "Lampiran bukti wajib untuk pengajuan ini.",
    );
    const id = randomUUID();
    await c.query(
      "INSERT INTO hr_request(id,employee_id,type_id,start_date,end_date,fraction,segment,reason,status,assigned_approver,snapshot,idempotency_key) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'PENDING',$9,$10,$11)",
      [
        id,
        actor.employee_id,
        input.type,
        input.start,
        input.end,
        segmentFraction(input.segment),
        input.segment,
        input.reason,
        result.approver,
        JSON.stringify(result),
        key,
      ],
    );
    for (const a of result.allocations) {
      await c.query("INSERT INTO hr_allocation(id,request_id,entitlement_id,amount) VALUES($1,$2,$3,$4)", [
        randomUUID(),
        id,
        a.entitlement_id,
        a.amount,
      ]);
      await c.query(
        "INSERT INTO hr_leave_ledger(id,entitlement_id,request_id,event,available_delta,reserved_delta,reason,actor_id) VALUES($1,$2,$3,'RESERVE',$4,$5,'Pengajuan dikirim',$6)",
        [randomUUID(), a.entitlement_id, id, -a.amount, a.amount, actor.id],
      );
    }
    if (proof) {
      storedKey = await writeProof(proof.buffer);
      await c.query("INSERT INTO hr_attachment(request_id,file_key,file_name,mime,size_bytes) VALUES($1,$2,$3,$4,$5)",
        [id, storedKey, proof.name, proof.mime, proof.buffer.length]);
    }
    await audit(c, actor.id, "REQUEST_SUBMITTED", id, { total: result.total });
    if (result.approver)
      await notify(
        c,
        result.approver,
        "Ada permohonan baru untuk ditinjau.",
        id,
      );
    else
      await c.query(
        "INSERT INTO notification(id,user_id,modul,message,link) SELECT gen_random_uuid(),user_id,'hr','Pengajuan menunggu HRD karena atasan belum tersedia.','/hr/requests/' || $1::text FROM hr_account_directory WHERE employee_id IS NOT NULL AND 'HRD'=ANY(roles) AND active AND id<>$2",
        [id, actor.id],
      );
    return id;
    });
  } catch (error) {
    // A lost COMMIT acknowledgement can still mean success. Remove only a proven orphan.
    if (storedKey) {
      try {
        const ref = await pool.query("SELECT 1 FROM hr_attachment WHERE file_key=$1", [storedKey]);
        if (!ref.rowCount) await removeProof(storedKey);
      } catch { console.error("Pemeriksaan lampiran tertunda."); }
    }
    throw error;
  }
}
export async function decide(
  actor: Actor,
  id: string,
  version: number,
  action: string,
  note: string,
) {
  return transaction(async (c) => {
    const owner = (
      await c.query("SELECT employee_id FROM hr_request WHERE id=$1", [id])
    ).rows[0];
    ensure(owner, "Permohonan tidak ditemukan.");
    await c.query("SELECT id FROM hr_employee WHERE id=$1 FOR UPDATE", [
      owner.employee_id,
    ]);
    const r = (
      await c.query("SELECT * FROM hr_request WHERE id=$1 FOR UPDATE", [id])
    ).rows[0];
    ensure(r, "Permohonan tidak ditemukan.");
    const self = actor.employee_id === r.employee_id;
    const review = canReview(actor, r);
    ensure(self || review, "Permohonan tidak ditemukan.");
    ensure(r.version === version, "Status sudah berubah. Muat ulang halaman.");
    let target = "";
    let effect = "";
    if (action === "WITHDRAW") {
      ensure(
        self && r.status === "PENDING",
        "Hanya pengajuan pending sendiri yang dapat ditarik.",
      );
      target = "WITHDRAWN";
      effect = "RELEASE";
    } else if (action === "CANCEL") {
      ensure(
        self && r.status === "APPROVED" && r.source === "PERSONAL",
        "Pembatalan hanya untuk permohonan pribadi yang disetujui.",
      );
      ensure(
        r.start_date >= today(),
        "Pembatalan tanggal yang sudah lewat perlu ditangani sebagai koreksi HRD di rilis berikutnya.",
      );
      ensure(note.length >= 3, "Isi alasan pembatalan.");
      target = "CANCEL_REQUESTED";
    } else {
      ensure(
        review,
        "Tidak berwenang atau Anda mencoba menyetujui pengajuan sendiri.",
      );
      ensure(
        !actor.roles.includes("HRD") || note.length >= 3,
        "Keputusan HRD wajib disertai alasan.",
      );
      if (action === "APPROVE") {
        ensure(r.status === "PENDING", "Hanya pending yang dapat disetujui.");
        const rule = (
          await c.query("SELECT version FROM hr_leave_type WHERE id=$1", [
            r.type_id,
          ])
        ).rows[0];
        ensure(
          rule.version === r.snapshot.ruleVersion,
          "Aturan jenis berubah. Pemohon perlu menarik dan mengajukan ulang.",
        );
        for (const [y, v] of Object.entries(r.snapshot.calendarVersions)) {
          const cal = (
            await c.query(
              "SELECT verified,version FROM hr_calendar_year WHERE year=$1",
              [Number(y)],
            )
          ).rows[0];
          ensure(
            cal?.verified && cal.version === v,
            "Kalender berubah. Pemohon perlu menarik dan mengajukan ulang.",
          );
        }
        target = "APPROVED";
        effect = "CONSUME";
      }
      if (action === "REJECT") {
        ensure(
          r.status === "PENDING" && note.length >= 3,
          "Penolakan membutuhkan status pending dan alasan.",
        );
        target = "REJECTED";
        effect = "RELEASE";
      }
      if (action === "APPROVE_CANCEL") {
        ensure(
          r.status === "CANCEL_REQUESTED" && note.length >= 3,
          "Pembatalan membutuhkan permintaan dan alasan.",
        );
        target = "CANCELLED";
        effect = "REFUND";
      }
      if (action === "REJECT_CANCEL") {
        ensure(
          r.status === "CANCEL_REQUESTED" && note.length >= 3,
          "Isi alasan menolak pembatalan.",
        );
        target = "APPROVED";
      }
    }
    ensure(target, "Tindakan tidak valid.");
    if (effect === "REFUND") {
      const corrected = await c.query("SELECT 1 FROM hr_request_correction WHERE request_id=$1 LIMIT 1", [id]);
      if (corrected.rowCount) {
        await setCorrectionCharge(c, {
          requestId: id, employeeId: r.employee_id, actorId: actor.id, date: r.start_date,
          amount: 0, reason: note,
        });
        effect = "";
      }
    }
    if (effect) {
      const allocations = (
        await c.query(
          "SELECT a.*,e.usable_until FROM hr_allocation a JOIN hr_entitlement e ON e.id=a.entitlement_id WHERE request_id=$1",
          [id],
        )
      ).rows;
      for (const a of allocations) {
        const n = Number(a.amount),
          expired = a.usable_until < today();
        const available = effect === "CONSUME" || expired ? 0 : n;
        await c.query(
          "INSERT INTO hr_leave_ledger(id,entitlement_id,request_id,event,available_delta,reserved_delta,used_delta,expired_delta,reason,actor_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
          [
            randomUUID(),
            a.entitlement_id,
            id,
            effect,
            available,
            effect === "REFUND" ? 0 : -n,
            effect === "CONSUME" ? n : effect === "REFUND" ? -n : 0,
            effect !== "CONSUME" && expired ? n : 0,
            note || action,
            actor.id,
          ],
        );
        if (available > 0) await settleCorrectionDebt(c, r.employee_id, a.entitlement_id, actor.id);
      }
      if (effect === "CONSUME")
        for (const day of r.snapshot.days as Day[])
          if (day.workAmount ?? day.amount)
            await c.query(
              "INSERT INTO hr_request_day(id,request_id,employee_id,date,fraction,department_id) VALUES($1,$2,$3,$4,$5,$6)",
              [
                randomUUID(),
                id,
                r.employee_id,
                day.date,
                day.reportAmount ?? reportedDayAmount(day.workAmount ?? day.amount, allocations.length > 0),
                day.department,
              ],
            );
    }
    await c.query(
      "UPDATE hr_request SET status=$2,version=version+1,updated_at=now() WHERE id=$1",
      [id, target],
    );
    await c.query("INSERT INTO hr_decision(id,request_id,actor_id,action,note,created_at) VALUES($1,$2,$3,$4,$5,now())", [
      randomUUID(),
      id,
      actor.id,
      action,
      note,
    ]);
    await audit(c, actor.id, action, id, { from: r.status, to: target });
    await notify(c, r.employee_id, `Status permohonan berubah: ${target}.`, id);
    if (target === "CANCEL_REQUESTED" && r.assigned_approver)
      await notify(
        c,
        r.assigned_approver,
        "Ada permintaan pembatalan untuk ditinjau.",
        id,
      );
  });
}
export async function expireBalances() {
  return transaction(async (c) => {
    const employees = (
      await c.query("SELECT id FROM hr_employee ORDER BY id FOR UPDATE")
    ).rows;
    let count = 0;
    for (const e of employees) {
      for (const b of await getBalances(c, e.id)) {
        if (b.usable_until < today() && b.available > 0) {
          await c.query(
            "INSERT INTO hr_leave_ledger(id,entitlement_id,event,available_delta,expired_delta,reason) VALUES($1,$2,'EXPIRE',$3,$4,'Masa berlaku hak berakhir')",
            [randomUUID(), b.id, -b.available, b.available],
          );
          count++;
        }
      }
    }
    return count;
  });
}
