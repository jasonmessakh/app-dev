import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pool } from "../../src/hr/db";
import { calendarEvents } from "../../src/calendar/events";
import type { CurrentUser } from "../../src/lib/auth";
import { calendarWindow, jakartaDate, upcomingEvents } from "../../src/calendar/domain";

assert.ok(new URL(process.env.DATABASE_URL || "").pathname.endsWith("_test"), "Jalankan pada database pengujian.");
after(() => pool.end());

test("Kalender menghormati tanggal efektif, perubahan sumber, dan batas peran", async () => {
  const start = "2042-07-01", end = "2042-08-01";
  assert.equal(jakartaDate(new Date("2042-06-30T17:00:00Z")), start);
  assert.equal(calendarWindow({ bulan: "2042-02", hari: "2042-02-31" }, start).day, "2042-02-01");
  assert.equal(calendarWindow({ bulan: "2044-02" }, start).days, 29);
  const { rows: [reg] } = await pool.query("INSERT INTO registration_sk(pilih_sk) VALUES('Cabang Uji') RETURNING id");
  async function account(roles: CurrentUser["roles"], codes: string[]) {
    const id = randomUUID(), profileId = randomUUID(), employee = randomUUID();
    await pool.query("INSERT INTO profile(id,full_name) VALUES($1,'Akun uji')", [profileId]);
    await pool.query("INSERT INTO auth_account(id,profile_id,name,email,password_hash) VALUES($1,$2,'Uji',$3,'unused')", [id, profileId, id + "@example.test"]);
    await pool.query("INSERT INTO profile_role(profile_id,role_code) SELECT $1,unnest($2::text[])", [profileId, codes]);
    await pool.query("INSERT INTO hr_employee(id,profile_id,code,starts_on) VALUES($1,$2,$3,'2040-01-01')", [employee, profileId, id]);
    const user: CurrentUser = { id, profileId, email: "", name: "", roles, roleCodes: codes, mustChangePassword: false };
    return { user, employee };
  }
  const member = await account(["anggota"], ["anggota"]);
  const interviewer = await account(["interviewer"], ["pewawancara","karyawan"]);
  const manager = await account([], ["atasan_1"]);
  const another = await account([], ["karyawan"]);
  const bpe = await account(["karyawan"], ["admin_bpe"]);
  const hr = await account([], ["hrd"]);
  const superAdmin = await account(["admin"], ["superadmin"]);
  await pool.query("INSERT INTO hr_reporting_line(employee_id,manager_id) VALUES($1,$2)", [interviewer.employee, manager.employee]);
  const { rows: [iv] } = await pool.query(
    "INSERT INTO interview_schedule(registration_sk_id,interviewer_id,scheduled_at) VALUES($1,$2,'2042-06-30T17:10:00Z') RETURNING id",
    [reg.id, interviewer.user.id]);
  const { rows: [session] } = await pool.query("INSERT INTO attendance_session(title,starts_at) VALUES('Sesi uji','2042-07-02T10:00:00Z') RETURNING id");
  const request = async (employee: string) => {
    const { rows: [r] } = await pool.query(`INSERT INTO hr_request(employee_id,type_id,start_date,end_date,fraction,segment,reason,status,snapshot,idempotency_key)
      VALUES($1,'ANNUAL',$2,'2042-07-03',1,'FULL','Rincian privat','APPROVED','{}',$3) RETURNING id`, [employee, start, randomUUID()]);
    await pool.query(`INSERT INTO hr_request_day(request_id,employee_id,date,fraction,department_id)
      VALUES($1,$2,$3,1,'EUNIKE'),($1,$2,'2042-07-03',1,'EUNIKE')`, [r.id, employee, start]);
    return r.id as string;
  };
  const own = await request(interviewer.employee), other = await request(another.employee);
  const read = (u: CurrentUser, mode: "personal" | "admin", filter?: "hr" | "sk") => calendarEvents(u,mode,start,end,filter);
  assert.deepEqual(await read(member.user,"personal"), []);
  assert.deepEqual(await read(member.user,"personal","hr"), []);
  assert.deepEqual(await read(another.user,"personal","sk"), []);
  const timed = await read(interviewer.user,"personal");
  assert.equal(timed.find(e => e.id === "wawancara:" + iv.id)?.time, "00:10");
  assert.equal(timed.filter(e => e.id === "hr:" + own).length, 2);
  assert(!timed.some(e => e.id === "hr:" + other || e.id === "absensi-sk:" + session.id));
  assert.equal(upcomingEvents(timed, new Date("2042-06-30T17:11:00Z")).length, 1);
  // Data behind the monthly list: retain both events on the same date and
  // each effective day of a multi-day request, in the order shown in the UI.
  assert.deepEqual(timed.map(event => [event.date, event.time]), [
    ["2042-07-01", null], ["2042-07-01", "00:10"], ["2042-07-03", null],
  ]);
  assert.deepEqual(await calendarEvents(interviewer.user, "personal", end, "2042-09-01"), []);
  const team = await read(manager.user,"personal");
  assert(team.length === 2 && team.every(e => e.title === "Tidak tersedia" && e.id === "hr:" + own));
  assert(!JSON.stringify(team).includes("Rincian privat"));
  assert.deepEqual(await read(manager.user,"admin"), []);
  assert.deepEqual(await read({...interviewer.user, mustChangePassword:true},"personal"), []);
  assert.deepEqual(await read(bpe.user,"admin","hr"), []);
  assert((await read(bpe.user,"admin")).some(e => e.href === "/admin/pendaftaran/" + reg.id));
  assert.equal((await read(bpe.user,"personal"))[0]?.href, "/staf/absensi/" + session.id);
  const office = await read(hr.user,"admin");
  assert.equal(office.length, 4);
  assert(office.every(e => e.module === "hr" && e.title !== "Tidak tersedia"));
  const all = await read(superAdmin.user,"admin");
  assert.equal(all.length,6);
  assert(all.filter(e => e.module === "hr").every(e => e.title === "Tidak tersedia"));
  await pool.query("UPDATE interview_schedule SET interviewer_id=$1,scheduled_at='2042-07-09T03:00:00Z' WHERE id=$2", [bpe.user.id,iv.id]);
  assert(!(await read(interviewer.user,"personal")).some(e => e.id === "wawancara:" + iv.id));
  assert((await read(bpe.user,"admin")).some(e => e.date === "2042-07-09" && e.time === "10:00"));
  await pool.query("UPDATE interview_schedule SET status='batal' WHERE id=$1", [iv.id]);
  await pool.query("DELETE FROM attendance_session WHERE id=$1", [session.id]);
  await pool.query("UPDATE hr_request SET status='CANCELLED' WHERE id=$1", [own]);
  assert.deepEqual(await read(bpe.user,"admin"), []);
  assert.deepEqual(await read(manager.user,"personal"), []);

  const typeId = "TEST_CALENDAR_HOURS_" + randomUUID();
  await pool.query(`INSERT INTO hr_leave_type(id,name,category,active,two_hours,four_hours)
    VALUES($1,'Izin uji jam','IZIN',true,true,true)`, [typeId]);
  for (const [segment, fraction, date, label] of [
    ["H2", 0.25, "2042-07-11", "2 jam"], ["H4", 0.5, "2042-07-15", "4 jam"],
  ] as const) {
    const id = randomUUID();
    await pool.query(`INSERT INTO hr_request(id,employee_id,type_id,start_date,end_date,fraction,segment,reason,
      status,snapshot,idempotency_key) VALUES($1,$2,$3,$4,$4,$5,$6,'Pribadi','APPROVED','{}',$7)`,
      [id, interviewer.employee, typeId, date, fraction, segment, randomUUID()]);
    await pool.query(`INSERT INTO hr_request_day(request_id,employee_id,date,fraction,department_id)
      VALUES($1,$2,$3,1,'EUNIKE')`, [id, interviewer.employee, date]);
    const event = (await read(interviewer.user, "personal", "hr")).find(item => item.id === "hr:" + id);
    assert.ok(event?.detail.endsWith(label));
  }
  assert.deepEqual(await read(member.user, "personal", "hr"), []);
});
