import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import JSZip from "jszip";
import { saveAccount, savePolicy } from "../../src/hr/admin-service";
import { pool } from "../../src/hr/db";
import type { Actor } from "../../src/hr/domain";
import { decide, expireBalances, preview, submit, type LeaveInput } from "../../src/hr/leave-service";
import { buildMonthlyReport } from "../../src/hr/monthly-report";
import { buildMonthlyReportXlsx } from "../../src/hr/monthly-report-xlsx";
import { personalBalance, personalStats, report, reportRoster, requestDetail } from "../../src/hr/queries";
import { correctRequest } from "../../src/hr/request-correction";

const db = new URL(process.env.DATABASE_URL || "postgres://invalid/invalid");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(db.hostname) && db.pathname.endsWith("_test"),
  "Gunakan PostgreSQL lokal kosong yang sudah dimigrasi dan bernama dengan akhiran _test.");
after(() => pool.end());

test("koreksi izin yang disetujui, pemulihan saldo dan rekap per tanggal kejadian", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2030-12-09T03:00:00Z") });
  const counts = await pool.query('SELECT count(*)::int AS n FROM auth_account');
  assert.equal(counts.rows[0].n, 0, "Jalankan pada database uji baru.");
  const adminId = randomUUID();
  await pool.query("INSERT INTO profile(id,full_name) VALUES ($1,'Admin koreksi')", [adminId]);
  const admin: Actor = { id: adminId, employee_id: null, full_name: "Admin koreksi", roles: ["SUPERADMIN"], must_change_password: false };
  async function account(code: string, roles: Actor["roles"], managerId = "", department = "EUNIKE") {
    const id = await saveAccount(admin, { name: code, code, email: code + "@example.test", password: randomUUID(),
      department, manager: managerId, roles, starts: "2028-01-01", active: true });
    await pool.query("UPDATE auth_account SET must_change_password=false WHERE profile_id=$1", [id]);
    const { rows: [employee] } = await pool.query("SELECT id FROM hr_employee WHERE profile_id=$1", [id]);
    return { id, employee_id: String(employee.id), full_name: code, roles, must_change_password: false };
  }
  const manager = await account("manager", ["KARYAWAN", "ATASAN_1"]);
  const other = await account("other-manager", ["KARYAWAN", "ATASAN_1"]);
  const hr = await account("hr", ["KARYAWAN", "HRD"]);
  const employee = await account("employee", ["KARYAWAN"], manager.employee_id);
  const ungranted = await account("ungranted", ["KARYAWAN"], manager.employee_id);
  const cancelled = await account("cancelled", ["KARYAWAN"], manager.employee_id);
  await pool.query("INSERT INTO hr_calendar_year VALUES (2030,true,1),(2031,true,1)");
  await pool.query("UPDATE hr_leave_type SET active=true,half_day=true,two_hours=true,four_hours=true,backdate_days=60 WHERE id='PERMIT_PRIVATE'");
  await pool.query("UPDATE hr_leave_type SET active=true,half_day=true,full_day=true,backdate_days=60 WHERE id='ANNUAL'");

  async function createRequest(owner: Actor, date: string, segment: "H2" | "H4") {
    const input: LeaveInput = { type: "PERMIT_PRIVATE", start: date, end: date, segment, reason: "Izin pribadi untuk uji" };
    const p = await preview(pool, owner, input);
    return submit(owner, input, randomUUID(), p.fingerprint);
  }
  const grant = (year: number, free: number, dryRun = false, department = "EUNIKE") => savePolicy(admin, {
    department, year, free, mandatory: 2, expiry: year + "-12-31",
  }, dryRun);
  const available = async (owner: Actor) => (await personalBalance(owner)).available;
  const when = "2030-12-09";
  const id = await createRequest(employee, when, "H2");

  await t.test("hak koreksi hanya berlaku sesudah persetujuan Atasan 1 yang tepat", async () => {
    await assert.rejects(() => correctRequest(manager, id, 1, "ANNUAL", "FULL", "Masih menunggu"));
    await decide(manager, id, 1, "APPROVE", "Izin semula disetujui");
    for (const actor of [employee, other, hr, admin]) {
      await assert.rejects(() => correctRequest(actor, id, 2, "ANNUAL", "FULL", "Uji kewenangan"));
    }
    await assert.rejects(() => correctRequest(manager, id, 2, "ANNUAL", "FULL", " "));
    await assert.rejects(() => correctRequest(manager, id, 2, "PERMIT_PRIVATE", "FULL", "Jenis tidak sesuai"));
    const viaHr = await createRequest(ungranted, when, "H2");
    await decide(hr, viaHr, 1, "APPROVE", "Atasan berhalangan");
    await assert.rejects(() => correctRequest(manager, viaHr, 2, "ANNUAL", "FULL", "Bukan pemeriksa awal"));
    assert.equal((await requestDetail(employee, id)).request.segment, "H2");
    assert.equal((await requestDetail(employee, id)).corrections.length, 0);
  });

  await t.test("izin H4 dapat dikoreksi walau pegawai belum menerima kuota sama sekali", async () => {
    const next = await createRequest(ungranted, "2030-12-10", "H4");
    await decide(manager, next, 1, "APPROVE", "Disetujui");
    t.mock.timers.setTime(new Date("2030-12-10T09:00:00Z").getTime());
    await correctRequest(manager, next, 2, "ANNUAL", "PM", "Realisasi setengah hari siang");
    assert.equal(await available(ungranted), -0.5);
  });

  await t.test("pembatalan yang disetujui menghapus potongan koreksi tanpa jatah dan menghapus hari rekap", async () => {
    const next = await createRequest(cancelled, "2030-12-10", "H2");
    await decide(manager, next, 1, "APPROVE", "Disetujui");
    await correctRequest(manager, next, 2, "ANNUAL", "FULL", "Izin dikoreksi satu hari");
    assert.equal(await available(cancelled), -1);
    await decide(cancelled, next, 3, "CANCEL", "Pembatalan pada tanggal kejadian");
    assert.equal(await available(cancelled), -1);
    await decide(manager, next, 4, "APPROVE_CANCEL", "Pembatalan dikonfirmasi");
    assert.equal(await available(cancelled), 0);
    assert.equal((await report(hr, 2030)).filter(d => d.request_id === next).length, 0);
    await assert.rejects(() => correctRequest(manager, next, 5, "ANNUAL", "AM", "Sudah dibatalkan"));
  });

  await t.test("hari libur mengikuti aturan target dan tetap memakai tanggal asal", async () => {
    const dayOff = "2030-12-07";
    await pool.query("UPDATE hr_leave_type SET counting='CALENDAR' WHERE id='PERMIT_PRIVATE'");
    const next = await createRequest(cancelled, dayOff, "H4");
    await decide(manager, next, 1, "APPROVE", "Izin pada hari kalender");
    await assert.rejects(() => correctRequest(manager, next, 2, "ANNUAL", "FULL", "Target hari kerja"));
    await pool.query("UPDATE hr_leave_type SET counting='CALENDAR' WHERE id='ANNUAL'");
    await correctRequest(manager, next, 2, "ANNUAL", "PM", "Cuti kalender setengah hari");
    assert.deepEqual((await report(hr, 2030)).filter(d => d.request_id === next).map(d => [d.date, d.fraction]), [[dayOff, 0.5]]);
    await pool.query("UPDATE hr_leave_type SET counting='WORKING' WHERE id='ANNUAL'");
    await assert.rejects(() => correctRequest(manager, next, 3, "ANNUAL", "FULL", "Kembali ke hitungan hari kerja"));
  });

  await grant(2030, 0.5);
  await t.test("koreksi berulang membukukan selisih dan menolak penyimpanan ganda", async () => {
    assert.equal(await available(employee), 0.5);
    await correctRequest(manager, id, 2, "ANNUAL", "AM", "Realisasi setengah hari");
    assert.equal(await available(employee), 0);
    await assert.rejects(() => correctRequest(manager, id, 3, "ANNUAL", "FULL", "Pratinjau sudah usang", 99), /saldo/i);
    const otherHalf: LeaveInput = { type: "PERMIT_PRIVATE", segment: "PM", start: when, end: when, reason: "Pengajuan sore terpisah" };
    const later = await preview(pool, employee, otherHalf);
    const laterId = await submit(employee, otherHalf, randomUUID(), later.fingerprint);
    await assert.rejects(() => correctRequest(manager, id, 3, "ANNUAL", "FULL", "Bentrok dengan izin sore"), /aktif|overlap|bentrok/i);
    assert.equal((await requestDetail(employee, id)).request.version, 3);
    assert.equal(await available(employee), 0);
    await decide(employee, laterId, 1, "WITHDRAW", "Izin sore ditarik");
    const concurrent = await Promise.allSettled([
      correctRequest(manager, id, 3, "ANNUAL", "FULL", "Realisasi menjadi satu hari"),
      correctRequest(manager, id, 3, "ANNUAL", "FULL", "Realisasi menjadi satu hari"),
    ]);
    assert.equal(concurrent.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(await available(employee), -0.5);
    await correctRequest(manager, id, 4, "ANNUAL", "PM", "Perbaikan pencatatan jam pulang");
    assert.equal(await available(employee), 0);
    await correctRequest(manager, id, 5, "ANNUAL", "FULL", "Durasi akhir terverifikasi");
    assert.equal(await available(employee), -0.5);
    const detail = await requestDetail(employee, id);
    assert.equal(detail.request.id, id);
    assert.equal(detail.request.status, "APPROVED");
    assert.equal(detail.request.start_date, when);
    assert.deepEqual(detail.corrections.map(item => [item.previous_segment, item.next_segment, item.actor_name]),
      [["H2", "AM", manager.full_name], ["AM", "FULL", manager.full_name], ["FULL", "PM", manager.full_name], ["PM", "FULL", manager.full_name]]);
    assert.deepEqual((await requestDetail(hr, id)).corrections, detail.corrections);
    await assert.rejects(() => requestDetail(other, id));
    const notes = await pool.query(
      "SELECT count(*)::int AS n FROM notification WHERE link=$1 AND user_id=(SELECT user_id FROM profile WHERE id=$2)",
      ["/hr/requests/" + id, employee.id]);
    assert.ok(notes.rows[0].n >= 4);
    const regular: LeaveInput = { type: "ANNUAL", segment: "FULL", start: "2030-12-12", end: "2030-12-12", reason: "Pengajuan biasa" };
    await assert.rejects(() => preview(pool, employee, regular), /saldo/i);
  });

  await t.test("rekap per tanggal kejadian, statistik dan Excel menghitung satu hari satu kali", async () => {
    const details = (await report(hr, 2030)).filter(d => d.employee_id === employee.employee_id);
    assert.deepEqual(details.map(d => [d.request_id, d.date, d.category, d.fraction]), [[id, when, "CUTI", 1]]);
    assert.deepEqual(await personalStats(employee, 2030), { CUTI: 1, SAKIT: 0, IZIN: 0 });
    const roster = (await reportRoster(hr, 2030)).filter(p => p.employee_id === employee.employee_id);
    const monthly = buildMonthlyReport(roster, details);
    const zip = await JSZip.loadAsync(await buildMonthlyReportXlsx(monthly, 2030, ""), { checkCRC32: true });
    const xml = await zip.file("xl/worksheets/sheet1.xml")!.async("string");
    assert.match(xml, /<c r="AK4"[^>]*><v>1<\/v><\/c>/);
    assert.match(xml, /<c r="AN4"[^>]*><f>[^<]*<\/f><v>1<\/v><\/c>/);
    assert.match(xml, /<c r="AL4"[^>]*><f>[^<]*<\/f><v>0<\/v><\/c>/);
  });

  await t.test("minus bertahan melewati kedaluwarsa dan mengurangi jatah berikutnya sekali", async () => {
    t.mock.timers.setTime(new Date("2031-01-02T08:00:00Z").getTime());
    await expireBalances();
    assert.equal(await available(employee), -0.5);
    await grant(2031, 12, true);
    assert.equal(await available(employee), -0.5);
    await grant(2031, 12);
    await grant(2031, 12);
    assert.equal(await available(employee), 11.5);
    assert.equal((await personalBalance(employee)).grant, 12);
    assert.deepEqual(await personalStats(employee, 2031), { CUTI: 0, SAKIT: 0, IZIN: 0 });
    await correctRequest(manager, id, 6, "ANNUAL", "AM", "Koreksi kembali sesudah kuota terbit");
    assert.equal(await available(employee), 12);
    assert.deepEqual(await personalStats(employee, 2030), { CUTI: 0.5, SAKIT: 0, IZIN: 0 });
  });
  await t.test("kuota berikut yang sudah terbit hanya melunasi sebagian dan mempertahankan presisi dua desimal", async () => {
    const subject = await account("pecahan", ["KARYAWAN"], manager.employee_id, "SK");
    await grant(2031, 0.33, false, "SK");
    await grant(2032, 0.12, false, "SK");
    await grant(2034, 3, false, "SK");
    assert.equal(await available(subject), 0.33);
    const corrected = await createRequest(subject, "2031-01-02", "H2");
    await decide(manager, corrected, 1, "APPROVE", "Disetujui");
    await correctRequest(manager, corrected, 2, "ANNUAL", "FULL", "Kembali setelah satu hari");
    assert.equal(await available(subject), -0.67);
    t.mock.timers.setTime(new Date("2032-01-02T08:00:00Z").getTime());
    await expireBalances();
    assert.equal(await available(subject), -0.55);
    t.mock.timers.setTime(new Date("2033-01-02T08:00:00Z").getTime());
    await grant(2033, 12, false, "SK");
    await grant(2033, 12, false, "SK");
    assert.equal(await available(subject), 11.45);
    assert.equal((await personalBalance(subject, "2034-01-02")).available, 3);
    assert.deepEqual(await personalStats(subject, 2033), { CUTI: 0, SAKIT: 0, IZIN: 0 });
  });

});
