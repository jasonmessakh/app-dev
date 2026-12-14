import { createHash, randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { allocate, dateRange, isHourly, reportedDayAmount, segmentFraction, type Balance, type Segment } from "../../hr/domain";
import type { DemoTransaction } from "./employees";
import { demoId, employees } from "./fixtures";
import { auditLog, notification } from "../schema-core";
import {
  hrAllocation, hrAssignment, hrCalendarDay, hrCalendarYear, hrDecision, hrEntitlement, hrLeaveLedger, hrLeaveType,
  hrPolicy, hrRequest, hrRequestDay,
} from "../schema-hr";

const year = 2027;
const expiry = "2028-03-31";
const rules = [
  { id: "DEMO_ANNUAL", name: "Simulasi · Cuti tahunan", category: "CUTI", deduction: "FREE", maxDays: "12", proofAfter: "0" },
  { id: "DEMO_SICK", name: "Simulasi · Sakit", category: "SAKIT", deduction: "NONE", maxDays: "7", proofAfter: "2" },
  { id: "DEMO_PERMIT", name: "Simulasi · Izin pribadi", category: "IZIN", deduction: "NONE", maxDays: "3", proofAfter: "0" },
] as const;

type Status = "APPROVED" | "PENDING" | "REJECTED" | "WITHDRAWN" | "CANCEL_REQUESTED" | "CANCELLED";
type Case = [login: string, start: string, length: number, segment: Segment, status: Status, reason: string];

const cases: Case[][] = [
  [
    ["livia", "2027-01-13", 2, "FULL", "APPROVED", "Mendampingi orang tua di luar kota."],
    ["sinta", "2027-02-17", 1, "FULL", "APPROVED", "Menghadiri acara keluarga."],
    ["bayu", "2027-04-14", 2, "FULL", "APPROVED", "Berkunjung ke keluarga setelah jadwal wawancara selesai."],
    ["nara", "2027-07-14", 1, "FULL", "APPROVED", "Mengantar anak pada hari pertama sekolah."],
    ["elsa", "2027-09-15", 2, "FULL", "APPROVED", "Menyesuaikan jadwal pindah tempat tinggal."],
    ["tia", "2027-12-08", 2, "FULL", "PENDING", "Merencanakan perjalanan keluarga."],
    ["daniel", "2027-05-12", 1, "FULL", "REJECTED", "Mengajukan libur setelah rapat cabang."],
    ["rio", "2027-06-16", 2, "FULL", "WITHDRAWN", "Menyiapkan kepindahan keluarga."],
    ["mira", "2027-11-17", 1, "FULL", "CANCEL_REQUESTED", "Mengurus pertemuan keluarga di luar kota."],
    ["livia", "2027-08-18", 1, "FULL", "CANCELLED", "Menemani keluarga dalam perjalanan singkat."],
  ],
  [
    ["mira", "2027-01-20", 1, "FULL", "APPROVED", "Perlu beristirahat untuk pemulihan."],
    ["elsa", "2027-02-10", 2, "FULL", "APPROVED", "Memerlukan waktu pemulihan di rumah."],
    ["rio", "2027-04-07", 1, "FULL", "APPROVED", "Menjalani pemeriksaan dan istirahat sehari."],
    ["daniel", "2027-06-09", 2, "FULL", "APPROVED", "Mengikuti anjuran istirahat setelah pemeriksaan."],
    ["livia", "2027-10-13", 1, "FULL", "APPROVED", "Mengikuti kontrol dan pemulihan."],
    ["bayu", "2027-12-15", 1, "FULL", "PENDING", "Memerlukan satu hari untuk beristirahat."],
    ["tia", "2027-05-19", 1, "FULL", "REJECTED", "Mengajukan waktu untuk pemeriksaan kesehatan."],
    ["nara", "2027-07-07", 1, "FULL", "WITHDRAWN", "Menjalani pemeriksaan lanjutan."],
    ["sinta", "2027-11-10", 1, "FULL", "CANCEL_REQUESTED", "Menyisihkan satu hari untuk kontrol terjadwal."],
    ["elsa", "2027-08-11", 1, "FULL", "CANCELLED", "Menyiapkan waktu untuk pemeriksaan lanjutan."],
  ],
  [
    ["rio", "2027-02-03", 1, "AM", "APPROVED", "Mengambil dokumen administrasi keluarga pada pagi hari."],
    ["tia", "2027-03-17", 1, "FULL", "APPROVED", "Mendampingi orang tua menyelesaikan administrasi."],
    ["bayu", "2027-05-05", 1, "H4", "APPROVED", "Menghadiri pertemuan wali murid setelah makan siang."],
    ["rio", "2027-08-04", 1, "FULL", "APPROVED", "Mendampingi anggota keluarga ke luar kota."],
    ["nara", "2027-10-20", 1, "H2", "APPROVED", "Memperbarui dokumen di kantor pelayanan."],
    ["nara", "2027-12-22", 1, "H2", "PENDING", "Menghadiri pengambilan rapor anak pada siang hari."],
    ["elsa", "2027-04-21", 1, "AM", "REJECTED", "Menyesuaikan jadwal pengurusan dokumen."],
    ["sinta", "2027-06-23", 1, "PM", "WITHDRAWN", "Mendampingi keluarga menghadiri konsultasi sekolah."],
    ["livia", "2027-11-24", 1, "PM", "CANCEL_REQUESTED", "Menjemput anggota keluarga yang tiba siang hari."],
    ["daniel", "2027-09-08", 1, "AM", "CANCELLED", "Mengantar anak ke pertemuan sekolah."],
  ],
];

export const demoHrRequestIds = cases.flat().map((_, i) =>
  `de452027-daf0-4100-a000-${String(i + 1).padStart(12, "0")}`);

const transitions = {
  APPROVED: ["APPROVE"], PENDING: [], REJECTED: ["REJECT"], WITHDRAWN: ["WITHDRAW"],
  CANCEL_REQUESTED: ["APPROVE", "CANCEL"], CANCELLED: ["APPROVE", "CANCEL", "APPROVE_CANCEL"],
} as const;
const steps = {
  APPROVE: ["APPROVED", "Jadwal dan cakupan kerja sudah diperiksa."],
  REJECT: ["REJECTED", "Tanggal perlu dikoreksi. Silakan ajukan ulang setelah konfirmasi."],
  WITHDRAW: ["WITHDRAWN", "Jadwal berubah sebelum pemeriksaan selesai."],
  CANCEL: ["CANCEL_REQUESTED", "Kegiatan dijadwalkan ulang. Saya dapat bekerja pada tanggal tersebut."],
  APPROVE_CANCEL: ["CANCELLED", "Perubahan jadwal sudah dikonfirmasi."],
} as const;

type Person = { account: string; employee: string; profile: string; user: string; department: string; manager: string | null };
function dateAfter(start: string, days: number) {
  return new Date(Date.parse(start) + days * 86400000).toISOString().slice(0, 10);
}

export async function insertDemoHr(tx: DemoTransaction) {
  const existing = await tx.select({ id: hrRequest.id }).from(hrRequest).where(inArray(hrRequest.id, demoHrRequestIds));
  if (existing.length === demoHrRequestIds.length) return;
  if (existing.length) throw Error("Sebagian transaksi HR demo sudah terpasang. Periksa basis latihan sebelum melanjutkan.");

  const sampleAccounts = sql.join(employees.map((_, i) => sql`${demoId("account", i + 1)}::uuid`), sql`, `);
  const directory = await tx.execute<Person>(sql`
    SELECT d.account_id AS account, d.employee_id AS employee, d.id AS profile, d.user_id AS "user",
      unit.id AS department, line.manager_id AS manager
    FROM hr_account_directory d
    JOIN LATERAL (SELECT department_id FROM hr_assignment WHERE employee_id = d.employee_id
      AND effective_on <= DATE '2027-01-01' ORDER BY effective_on DESC LIMIT 1) a ON true
    JOIN hr_department unit ON unit.id = a.department_id
    LEFT JOIN hr_reporting_line line ON line.employee_id = d.employee_id
    WHERE d.account_id IN (${sampleAccounts})`);
  if (directory.length !== employees.length) throw Error("Penempatan awal sepuluh pegawai demo belum lengkap.");
  const people = new Map(employees.map((person, i) => {
    const identity = directory.find(p => p.account === demoId("account", i + 1));
    if (!identity) throw Error("Identitas pegawai untuk skenario HR belum lengkap.");
    return [person.login, identity] as const;
  }));
  const hr = people.get("nara");
  if (!hr) throw Error("Pemeriksa HRD demo belum tersedia.");

  const insertedCalendar = await tx.insert(hrCalendarYear).values({ year, verified: true })
    .onConflictDoNothing().returning({ year: hrCalendarYear.year });
  if (insertedCalendar.length) {
    const closures = [
      ["2027-01-26", "EUNIKE", "Pemeriksaan instalasi listrik"],
      ["2027-02-23", "SK", "Perawatan ruang kegiatan"],
      ["2027-03-23", "EUREKA", "Pemeliharaan panel gedung"],
      ["2027-04-27", "RSK", "Pemeriksaan jaringan air"],
      ["2027-05-25", "EUNIKE", "Pembersihan gedung berkala"],
      ["2027-06-29", "SK", "Perbaikan akses ruang kelas"],
      ["2027-07-27", "EUREKA", "Pemeliharaan sarana kantor"],
      ["2027-08-24", "RSK", "Penggantian instalasi pendingin"],
      ["2027-09-28", "EUNIKE", "Perbaikan saluran air"],
      ["2027-10-26", "SK", "Pemeliharaan aula utama"],
    ];
    await tx.insert(hrCalendarDay).values(closures.map(([date, departmentID, title]) => ({
      date, departmentID, name: "Simulasi · " + title, kind: "FOUNDATION", source: "Agenda penutupan unit fiktif 2027",
    }))).onConflictDoNothing();
  }
  const [calendar] = await tx.select().from(hrCalendarYear).where(eq(hrCalendarYear.year, year));
  if (!calendar.verified) throw Error("Kalender 2027 sudah ada dan belum diverifikasi. Tinjau di pengaturan HR.");
  await tx.insert(hrLeaveType).values(rules.map(r => ({
    ...r, active: true, fullDay: true, halfDay: r.category === "IZIN", twoHours: r.category === "IZIN",
    fourHours: r.category === "IZIN", backdateDays: 2,
  })));

  for (const department of new Set(directory.map(p => p.department))) {
    await tx.insert(hrPolicy).values({ departmentID: department, year, freeQuota: "12", mandatoryQuota: "2", expiryDate: expiry }).onConflictDoNothing();
    const [policy] = await tx.select().from(hrPolicy).where(and(eq(hrPolicy.departmentID, department), eq(hrPolicy.year, year)));
    if (Number(policy.freeQuota) !== 12 || Number(policy.mandatoryQuota) !== 2 || policy.expiryDate !== expiry) {
      throw Error("Kebijakan 2027 berbeda dari skenario latihan. Gunakan basis demo baru.");
    }
  }
  for (const p of directory) {
    for (const [bucket, quota, until] of [["FREE", "12", expiry], ["MANDATORY", "2", "2027-12-31"]] as const) {
      const [entitlement] = await tx.insert(hrEntitlement).values({ employeeID: p.employee, year, bucket, usableUntil: until })
        .onConflictDoNothing().returning();
      if (!entitlement) {
        const [existingRight] = await tx.execute<{ valid: boolean }>(sql`
          SELECT e.usable_until = ${until}::date AND COALESCE(SUM(l.available_delta), 0) = ${quota}::numeric AS valid
          FROM hr_entitlement e LEFT JOIN hr_leave_ledger l ON l.entitlement_id = e.id AND l.event IN ('GRANT','ADJUST')
          WHERE e.employee_id = ${p.employee} AND e.year = ${year} AND e.bucket = ${bucket}
          GROUP BY e.id`);
        if (!existingRight?.valid) throw Error("Hak cuti yang sudah ada berbeda dari kuota simulasi. Gunakan basis demo baru.");
        continue;
      }
      await tx.insert(hrLeaveLedger).values({ entitlementID: entitlement.id, event: "GRANT", availableDelta: quota,
        reason: "Penerbitan kuota simulasi 2027", createdAt: new Date("2027-01-01T01:00:00Z") });
    }
  }

  const rio = people.get("rio")!;
  await tx.insert(hrAssignment).values({ employeeID: rio.employee, departmentID: "EUNIKE", effectiveOn: "2027-07-01" }).onConflictDoNothing();
  const [transfer] = await tx.select().from(hrAssignment).where(and(eq(hrAssignment.employeeID, rio.employee), eq(hrAssignment.effectiveOn, "2027-07-01")));
  if (transfer.departmentID !== "EUNIKE") throw Error("Mutasi yang sudah tercatat berbeda dari skenario latihan.");
  const fixtures = cases.flatMap((items, group) => items.map((item, index) => ({
    item, rule: rules[group], requestID: demoHrRequestIds[group * 10 + index],
    submitted: dateAfter(item[1], group === 1 ? 0 : -4),
  }))).sort((a, b) => a.submitted.localeCompare(b.submitted));

  for (const { item, rule, requestID, submitted } of fixtures) {
    const [login, start, length, segment, status, reason] = item;
    const owner = people.get(login)!;
    const reviewer = owner.manager ? directory.find(p => p.employee === owner.manager) : hr;
    if (!reviewer || reviewer.employee === owner.employee) throw Error("Pemeriksa skenario HR tidak sesuai.");
    const end = dateAfter(start, length - 1);
    const fraction = segmentFraction(segment);
    const deducts = !isHourly(segment) && rule.deduction === "FREE";
    const workdays = await tx.execute<{ date: string; department: string; is_workday: boolean }>(sql`
      SELECT day::date::text AS date, dept.id AS department,
        NOT (EXTRACT(DOW FROM day)::int = ANY(dept.off_days) OR EXISTS (
          SELECT 1 FROM hr_calendar_day h WHERE h.date = day::date AND (h.department_id IS NULL OR h.department_id = dept.id)
        )) AS is_workday
      FROM generate_series(${start}::date, ${end}::date, interval '1 day') AS day
      JOIN LATERAL (SELECT department_id FROM hr_assignment WHERE employee_id = ${owner.employee}
        AND effective_on <= day::date ORDER BY effective_on DESC LIMIT 1) a ON true
      JOIN hr_department dept ON dept.id = a.department_id ORDER BY day`);
    if (workdays.length !== dateRange(start, end).length || workdays.some(d => !d.is_workday)) {
      throw Error(`Tanggal latihan ${start} bertabrakan dengan penempatan atau kalender tujuan. Gunakan basis demo baru.`);
    }
    const conflict = await tx.execute(sql`SELECT 1 FROM hr_request r JOIN hr_leave_type t ON t.id=r.type_id
      CROSS JOIN LATERAL jsonb_array_elements(r.snapshot->'days') AS d
      WHERE r.employee_id = ${owner.employee} AND r.status IN ('PENDING','APPROVED','CANCEL_REQUESTED')
        AND r.start_date <= ${end} AND r.end_date >= ${start}
        AND ((t.category = 'IZIN' AND ${rule.category} = 'IZIN') OR r.segment IN ('FULL','H2','H4')
          OR ${segment} IN ('FULL','H2','H4') OR r.segment = ${segment})
        AND (d->>'date') BETWEEN ${start} AND ${end} AND (d->>'amount')::numeric > 0 LIMIT 1`);
    if (conflict.length) throw Error(`Sudah ada pengajuan pada tanggal latihan ${start}. Periksa basis demo.`);
    const days = workdays.map(d => ({ date: d.date, department: d.department, amount: fraction, workAmount: fraction, reportAmount: reportedDayAmount(fraction, deducts), reason: "Hari kerja" }));
    const balances = Array.from(await tx.execute<Balance & Record<string, unknown>>(sql`
      SELECT id, year, bucket, usable_until::text, available, reserved, used, expired
      FROM hr_balance WHERE employee_id = ${owner.employee} ORDER BY year, bucket`));
    const allocations = deducts ? allocate(days, balances, submitted) : [];
    const input = { type: rule.id, start, end, segment, reason };
    const total = fraction * length;
    const core = { counting: "WORKING", days, total, allocations, balances, approver: owner.manager,
      ruleVersion: 1, calendarVersions: { [year]: calendar.version }, requiresProof: false };
    const fingerprint = createHash("sha256").update(JSON.stringify({ input, ...core })).digest("hex");
    const actions = transitions[status];
    const submittedAt = new Date(submitted + "T01:00:00Z");
    const at = (n: number) => new Date(submittedAt.getTime() + n * 3600000);
    await tx.insert(hrRequest).values({ id: requestID, employeeID: owner.employee, typeID: rule.id, startDate: start,
      endDate: end, fraction: String(fraction), segment, reason, status, assignedApprover: owner.manager, version: actions.length + 1,
      snapshot: { ...core, fingerprint }, idempotencyKey: randomUUID(), createdAt: submittedAt, updatedAt: at(actions.length) });
    const link = "/hr/requests/" + requestID;
    await tx.insert(notification).values({ userID: reviewer.user, modul: "hr", link, message: "Ada permohonan baru untuk ditinjau.", createdAt: submittedAt });
    await tx.insert(auditLog).values({ actorID: owner.profile, modul: "hr", entityID: requestID, action: "REQUEST_SUBMITTED", detail: { total }, createdAt: submittedAt });
    for (const a of allocations) {
      await tx.insert(hrAllocation).values({ requestID, entitlementID: a.entitlement_id, amount: String(a.amount) });
      await tx.insert(hrLeaveLedger).values({ requestID, entitlementID: a.entitlement_id, event: "RESERVE", availableDelta: String(-a.amount),
        reservedDelta: String(a.amount), actorID: owner.profile, reason: "Pengajuan dikirim", createdAt: submittedAt });
    }
    let previous = "PENDING";
    for (const [i, action] of actions.entries()) {
      const [next, note] = steps[action];
      const actor = action === "WITHDRAW" || action === "CANCEL" ? owner : reviewer;
      const time = at(i + 1);
      await tx.insert(hrDecision).values({ requestID, actorID: actor.profile, action, note, createdAt: time });
      await tx.insert(auditLog).values({ actorID: actor.profile, modul: "hr", entityID: requestID, action,
        detail: { from: previous, to: next }, createdAt: time });
      await tx.insert(notification).values({ userID: owner.user, modul: "hr", link, message: `Status permohonan berubah: ${next}.`, createdAt: time });
      if (action === "CANCEL" && owner.manager) await tx.insert(notification).values({ userID: reviewer.user, modul: "hr",
        link, message: "Ada permintaan pembatalan untuk ditinjau.", createdAt: time });
      if (action === "APPROVE") await tx.insert(hrRequestDay).values(days.map(d => ({ requestID, employeeID: owner.employee,
        date: d.date, fraction: String(d.reportAmount), departmentID: d.department })));
      for (const a of allocations) {
        if (action === "CANCEL") continue;
        const consume = action === "APPROVE", refund = action === "APPROVE_CANCEL";
        await tx.insert(hrLeaveLedger).values({ requestID, entitlementID: a.entitlement_id,
          event: consume ? "CONSUME" : refund ? "REFUND" : "RELEASE", reason: note, actorID: actor.profile, createdAt: time,
          availableDelta: String(consume ? 0 : a.amount), reservedDelta: String(refund ? 0 : -a.amount),
          usedDelta: String(consume ? a.amount : refund ? -a.amount : 0) });
      }
      previous = next;
    }
  }
}
