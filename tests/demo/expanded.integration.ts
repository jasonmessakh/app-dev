import assert from "node:assert/strict";
import { after, test } from "node:test";
import { demoDomain, demoId, employees, getDemoInitialPassword } from "../../src/db/demo/fixtures";
import { pool } from "../../src/hr/db";
import { report, reportRoster } from "../../src/hr/queries";
import type { Actor } from "../../src/hr/domain";
import { verifyPassword } from "../../src/lib/password";
import { canUseAdminPortal, effectivePortalRoles } from "../../src/lib/portal-roles";
import type { Role } from "../../src/db/schema-auth";
import { countedMeetings } from "../../src/member-attendance/report-data";
import { semesterMatrix } from "../../src/member-attendance/report";

after(() => pool.end());

test("akun demo membuka pintu sesuai penugasan dan memiliki identitas masing-masing", async () => {
  const parents = Array.from({ length: 10 }, (_, index) => {
    const number = String(index + 1).padStart(2, "0");
    return ["ayah", "ibu"].map(role => `keluarga${number}.${role}@${demoDomain}`);
  }).flat();
  const admin = `admin.demo@${demoDomain}`;
  const expected = [...parents, admin];
  const { rows } = await pool.query<{
    email: string; password_hash: string; must_change_password: boolean; active: boolean;
    role_codes: string[]; roles: Role[]; user_id: string; profile_id: string;
  }>(`select a.email, a.roles, a.password_hash, a.must_change_password, a.active,
       p.id as profile_id, u.id as user_id,
       array(select role_code from profile_role where profile_id = p.id) as role_codes
     from auth_account a join profile p on p.id = a.profile_id
     join "user" u on u.id = p.user_id and lower(u.email) = a.email
     where a.email = any($1::text[])`, [expected]);
  assert.equal(rows.length, expected.length);
  assert.equal(new Set(rows.map(row => row.profile_id)).size, expected.length);
  assert.equal(new Set(rows.map(row => row.user_id)).size, expected.length);
  for (const row of rows) {
    const roles = effectivePortalRoles(row.roles, row.role_codes);
    const isAdmin = row.email === admin;
    assert.equal(canUseAdminPortal({ roles, roleCodes: row.role_codes }), isAdmin);
    assert.ok(roles.includes(isAdmin ? "admin" : "anggota"));
    assert.ok(row.active && row.must_change_password && verifyPassword(getDemoInitialPassword(), row.password_hash));
  }
});

test("grup demo berisi pengurus dan peserta yang dapat dibaca laporan semester", async () => {
  const families = await pool.query<{ profiles: number; accounts: number; children: number }>(`
    select count(distinct f.profile_id)::int as profiles, count(distinct a.id)::int as accounts,
      count(distinct f.profile_id) filter (where p.is_role_child and a.id is null)::int as children
    from profile_family f join profile p on p.id = f.profile_id
    left join auth_account a on a.profile_id = p.id
    where f.family_id::text like 'de422027-0000-4000-8000-%' group by f.family_id`);
  assert.equal(families.rows.length, 10);
  assert.ok(families.rows.every(row => row.profiles === 3 && row.accounts === 2 && row.children === 1));
  const { rows } = await pool.query<{
    id: string; group_id: string; dihitung: boolean; officer: boolean;
    participants: number; incomplete: boolean;
  }>(`select s.id, s.group_id, s.dihitung,
       exists(select 1 from profile_group g where g.profile_id = s.dibuat_oleh_profile_id
         and g.group_id = s.group_id and g.status = 'Aktif' and g.is_pengurus) as officer,
       count(a.id)::int as participants, bool_or(a.is_masuk is null) as incomplete
     from absensi_sesi s left join absensi a on a.sesi_id = s.id
     where s.id::text like 'de432027-0000-4000-8000-%'
     group by s.id order by s.id`);
  assert.equal(rows.length, 10);
  const groups = new Set(rows.map(row => row.group_id));
  assert.equal(groups.size, 5);
  assert.ok(rows.every(row => row.officer && row.participants === 5));
  assert.equal(rows.filter(row => !row.dihitung).length, 1);
  assert.equal(rows.filter(row => row.incomplete).length, 1);
  for (const group of groups) {
    const included = rows.filter(row => row.group_id === group && row.dihitung);
    const ids = new Set(included.map(row => row.id));
    const meetings = (await countedMeetings(group, "2027-S1")).filter(meeting => ids.has(meeting.id));
    assert.equal(meetings.length, included.length);
    const matrix = semesterMatrix(meetings);
    assert.equal(matrix.members.length, 5);
    assert.equal(matrix.incompleteCount, included.filter(row => row.incomplete).length);
  }
});

test("transaksi demo HR mempunyai hari efektif, enam status per kategori dan saldo konsisten", async () => {
  const { rows } = await pool.query<{ category: string; status: string; total: number; complete: boolean }>(`
    select t.category, r.status, count(*)::int as total,
      bool_and(exists(select 1 from hr_request_day d where d.request_id = r.id and d.employee_id = r.employee_id)
        = (r.status in ('APPROVED', 'CANCEL_REQUESTED', 'CANCELLED'))) as complete
    from hr_request r join hr_leave_type t on t.id = r.type_id
    where r.id::text like 'de452027-daf0-4100-a000-%'
    group by t.category, r.status`);
  const counts = { APPROVED: 5, PENDING: 1, REJECTED: 1, WITHDRAWN: 1, CANCEL_REQUESTED: 1, CANCELLED: 1 };
  for (const category of ["CUTI", "SAKIT", "IZIN"]) {
    const records = rows.filter(row => row.category === category);
    assert.deepEqual(Object.fromEntries(records.map(row => [row.status, row.total])), counts);
    assert.ok(records.every(row => row.complete));
  }
  const accounts = employees.map((_, index) => demoId("account", index + 1));
  const result = await pool.query<{ bucket: string; total: number; minimum: number }>(`
    select b.bucket, b.available + b.used + b.reserved + b.expired as total,
      least(b.available, b.used, b.reserved, b.expired) as minimum
    from hr_balance b join hr_employee e on e.id = b.employee_id
    join auth_account a on a.profile_id = e.profile_id where b.year = 2027 and a.id = any($1::uuid[])`, [accounts]);
  assert.equal(result.rows.length, 20);
  assert.ok(result.rows.every(row => row.minimum >= 0 && row.total === (row.bucket === "FREE" ? 12 : 2)));
});


test("rekap HRD 2027 mencakup pegawai tanpa transaksi dan unit kerja pada tanggal transaksi", async () => {
  const actor = await pool.query<Actor>(
    "select * from hr_account_directory where email = $1", [`nara@${demoDomain}`]);
  assert.equal(actor.rows.length, 1);
  const [rows, roster] = await Promise.all([report(actor.rows[0], 2027), reportRoster(actor.rows[0], 2027)]);
  const totals: Record<string, number> = {};
  for (const row of rows) totals[row.category] = (totals[row.category] ?? 0) + Number(row.fraction);
  assert.deepEqual(totals, { CUTI: 9, SAKIT: 8, IZIN: 6 });
  const dimas = roster.find(p => p.code === "DEMO27-10");
  assert.ok(dimas);
  assert.ok(!rows.some(row => row.employee_id === dimas.employee_id));
  const rio = rows.filter(row => row.code === "DEMO27-08");
  assert.deepEqual(new Set(rio.map(row => row.department_id)), new Set(["EUREKA", "EUNIKE"]));
});
