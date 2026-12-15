import assert from "node:assert/strict";
import { after, test } from "node:test";
import { cases, demoDomain, demoGroupIds, demoId, employees, getDemoInitialPassword } from "../../src/db/demo/fixtures";
import { pool } from "../../src/hr/db";
import { verifyPassword } from "../../src/lib/password";
import { portalToProfile } from "../../src/lib/portal-roles";

import { inArray } from "drizzle-orm";
import { db } from "../../src/db";
import { authAccount } from "../../src/db/schema-auth";
import { isDemoParentAccount } from "../../src/db/demo/parent-access";
import type { DUData } from "../../src/lib/daftar-ulang";
import { matchFamily } from "../../src/lib/sk-family-match";
import { provisionParents } from "../../src/lib/member-provisioning";

after(() => Promise.all([pool.end(), db.$client.end()]));
test("keadaan awal 10 pegawai demo, penempatan dan atasan langsung", async () => {
  const { rows } = await pool.query(`
    SELECT a.id, a.email, a.password_hash, a.must_change_password, a.roles, p.user_id,
      e.code, s.department_id, m.code AS manager,
      ARRAY(SELECT role_code FROM profile_role WHERE profile_id=p.id) AS codes
    FROM auth_account a JOIN profile p ON p.id=a.profile_id JOIN hr_employee e ON e.profile_id=p.id
      JOIN LATERAL (SELECT department_id FROM hr_assignment WHERE employee_id=e.id ORDER BY effective_on LIMIT 1) s ON true
      LEFT JOIN hr_reporting_line l ON l.employee_id=e.id
      LEFT JOIN hr_employee m ON m.id=l.manager_id WHERE a.id=ANY($1::uuid[]) ORDER BY e.code`,
    [employees.map((_, i) => demoId("account", i+1))]);
  assert.equal(rows.length, 10);
  assert.equal(new Set(rows.map(r => r.user_id)).size, 10);
  for (const [index, person] of employees.entries()) {
    const r = rows[index];
    assert.equal(r.email, person.login+"@"+demoDomain);
    assert.equal(r.department_id, person.department);
    assert.equal(r.manager, person.manager ? rows[employees.findIndex(p => p.login === person.manager)].code : null);
    assert.deepEqual(r.roles, person.portal ?? []);
    assert.deepEqual(new Set(r.codes), new Set(["karyawan", ...(person.extra ?? []), ...(person.portal ?? []).map(role => portalToProfile[role])]));
    assert.ok(r.must_change_password && verifyPassword(getDemoInitialPassword(), r.password_hash));
  }
});

test("10 skenario SK terhubung ke Visi Misi, isian, keputusan dan daftar ulang", async () => {
  const { rows } = await pool.query(`
    SELECT r.status, v.status AS vm, r.payment, d.status AS du,
      (SELECT count(*)::int FROM registration_sk_children WHERE registration_sk_id=r.id) AS kids,
      (SELECT count(*)::int FROM registration_sk_parents WHERE registration_sk_id=r.id) AS parents,
      (SELECT count(*)::int FROM registration_sk_reference WHERE registration_sk_id=r.id) AS refs,
      (SELECT count(*)::int FROM registration_sk_parents WHERE registration_sk_id=r.id AND is_fill) AS filled,
      (SELECT count(*)::int FROM registration_sk_reference WHERE registration_sk_id=r.id AND is_fill) AS ref_filled,
      (SELECT count(*)::int FROM interview_schedule WHERE registration_sk_id=r.id) AS interviews,
      (SELECT count(*)::int FROM attendance_record WHERE registration_sk_id=r.id) AS attendance,
      (SELECT count(*)::int FROM form_response WHERE subject_id IN (r.id,v.id)) AS responses
    FROM registration_sk r JOIN visi_misi v ON v.id=r.visi_misi_id AND v.registration_sk_id=r.id
      LEFT JOIN daftar_ulang d ON d.registration_sk_id=r.id WHERE r.id=ANY($1::uuid[]) ORDER BY r.id`,
    [cases.map((_, i) => demoId("registration", i+1))]);
  assert.equal(rows.length, 10);
  assert.deepEqual(rows.map(r => r.status), ["ditunda","tidak_lanjut",...Array(5).fill("diajukan"),"ditolak","diterima","diterima"]);
  for (const [i, r] of rows.entries()) {
    assert.equal(r.responses, 2);
    assert.equal(r.vm, i<2 ? "stop" : "lanjut");
    assert.equal(r.payment, i<2 ? null : "Belum");
    assert.equal(r.parents, i<2 ? 0 : 2);
    assert.equal(r.refs, r.parents);
    assert.equal(r.filled, i<3 ? 0 : i===3 ? 1 : 2);
    assert.equal(r.ref_filled, r.filled);
    assert.equal(r.kids, i<2 ? 0 : [5,8,9].includes(i) ? 2 : 1);
    assert.equal(r.interviews, i<4 ? 0 : i===5 ? 2 : 1);
    assert.equal(r.attendance, [2, 3, 4].includes(i) ? 8 : [5, 6, 8, 9].includes(i) ? 7 : 0);
    assert.equal(r.du, i<8 ? null : i===8 ? "menunggu" : "terisi");
  }
});

test("master demo dan isian grup per orang untuk latihan aktivasi", async () => {
  const ids = Object.values(demoGroupIds);
  const catalog = await pool.query('SELECT id FROM "group" WHERE is_active AND id=ANY($1::uuid[])', [ids]);
  assert.deepEqual(new Set(catalog.rows.map(row => row.id)), new Set(ids));
  const { rows: [waiting, filled] } = await pool.query("SELECT data FROM daftar_ulang WHERE registration_sk_id=ANY($1::uuid[]) ORDER BY registration_sk_id", [[demoId("registration",9), demoId("registration",10)]]);
  assert.deepEqual(waiting.data.anak.map((child: { fullName: string }) => child.fullName), ["Yara Mahesa", "Tania Mahesa"]);
  assert.deepEqual(filled.data.suami.groupIds, [demoGroupIds.kbkKg, demoGroupIds.turraOrtu]);
  assert.deepEqual(filled.data.istri.groupIds, [demoGroupIds.kbkAthalia]);
  assert.deepEqual(filled.data.anak[0].groupIds, [demoGroupIds.skYusuf]);
});

test("absensi calon SK memiliki tujuh sesi lengkap, satu sebagian dan dua kosong", async () => {
  const { rows } = await pool.query(`
    SELECT s.id, count(r.id)::int AS total,
           count(r.id) filter (where hadir)::int AS hadir
    FROM attendance_session s LEFT JOIN attendance_record r ON r.session_id=s.id
    WHERE s.title LIKE 'Demo 2027 · %'
    GROUP BY s.id ORDER BY s.starts_at`);
  assert.deepEqual(rows.map(r => r.total), [7, 7, 7, 7, 7, 7, 7, 3, 0, 0]);
  assert.ok(rows.slice(0, 7).every(r => r.hadir > 0 && r.hadir < r.total));
});

test("uji terisolasi pembuatan akses demo dan sandi latihan, dengan pembatalan transaksi", async () => {
  const id = demoId("registration", 10);
  const { rows: [registration] } = await pool.query("SELECT data FROM daftar_ulang WHERE registration_sk_id=$1", [id]);
  const data = registration.data as DUData;
  const rollback = Error("Pembatalan transaksi latihan");
  await assert.rejects(db.transaction(async tx => {
    assert.equal(await isDemoParentAccount(tx, id, data.suami.email), true);
    assert.equal(await isDemoParentAccount(tx, demoId("registration", 9), data.suami.email), false);
    assert.equal(await isDemoParentAccount(tx, id, "anggota@example.test"), false);
    const emails = [data.suami.email, data.istri.email];
    const accounts = () => tx.select().from(authAccount).where(inArray(authAccount.email, emails));
    assert.equal((await accounts()).length, 0);
    const { automatic } = await matchFamily(tx, data);
    assert.ok(automatic);
    await provisionParents(tx, data, id, automatic, true);
    const activated = await accounts();
    assert.equal(activated.length, 2);
    assert.ok(activated.every(a => a.mustChangePassword && verifyPassword(getDemoInitialPassword(), a.passwordHash)));
    throw rollback;
  }), error => error === rollback);
});
