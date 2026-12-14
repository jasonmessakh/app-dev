import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { before } from "node:test";
import { pool } from "../../src/hr/db";
import { countedMeetings, reportOptions } from "../../src/member-attendance/report-data";

import { semesterReport } from "../../src/member-attendance/report";

before(() => {
  const url = new URL(process.env.DATABASE_URL || "");
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && /^\/[\w-]+_test$/.test(url.pathname),
    "Gunakan PostgreSQL lokal berakhiran _test.");
});

test("filter semester memakai tanggal WIB, status dihitung, grup, dan nama peserta saat sesi dibuka", async () => {
  const profile = randomUUID();
  const group = randomUUID();
  const other = randomUUID();
  const sessions: string[] = [];
  try {
    await pool.query("insert into profile(id,full_name) values($1,'Nama terkini')", [profile]);
    await pool.query('insert into "group"(id,group_name) values ($1,\'Grup laporan sintetis\'),($2,\'Grup lain sintetis\')', [group, other]);
    for (const [i, date] of ["2026-06-30", "2026-07-01", "2026-07-01", "2026-12-31", "2027-01-01", "2026-10-08"].entries()) {
      const id = randomUUID();
      sessions.push(id);
      await pool.query(`insert into absensi_sesi(id,group_id,tanggal_wib,sesi_ke_hari_ini,nama,dihitung,dibuat_oleh_profile_id)
        values ($1,$2,$3,$4,'Contoh',$5,$6)`, [id, i === 5 ? other : group, date, i === 2 ? 2 : 1, i !== 2, profile]);
      await pool.query("insert into absensi(sesi_id,profile_id,nama_peserta,is_masuk) values ($1,$2,'Nama pada pertemuan',TRUE)", [id, profile]);
    }
    const options = (await reportOptions()).filter(o => o.id === group);
    assert.deepEqual(options.map(o => o.semester), ["2027-S1", "2026-S2", "2026-S1"]);
    const meetings = await countedMeetings(group, "2026-S2");
    assert.deepEqual(meetings.map(m => m.id), [sessions[1], sessions[3]]);
    assert.equal(meetings[1].entries[0].name, "Nama pada pertemuan");
  } finally {
    await pool.query("delete from absensi where sesi_id=ANY($1::uuid[])", [sessions]);
    await pool.query("delete from absensi_sesi where id=ANY($1::uuid[])", [sessions]);
    await pool.query('delete from "group" where id=ANY($1::uuid[])', [[group, other]]);
    await pool.query("delete from profile where id=$1", [profile]);
  }
});

test("laporan grup arsip memakai fakta unik dan tautan keluarga snapshot meski katalog bukan kelas anak", async () => {
  const familyId = randomUUID(), groupId = randomUUID(), sessionId = randomUUID();
  const profiles = [randomUUID(), randomUUID(), randomUUID()];
  const [first, second, father] = profiles;
  const policy = { typeId: randomUUID(), version: 2, childClass: true, trackCompanions: true, includeOfficers: true, splitOfficers: true };
  try {
    await pool.query("INSERT INTO profile(id, full_name) SELECT p, 'Nama profil kini' FROM unnest($1::uuid[]) p", [profiles]);
    await pool.query("INSERT INTO family(id,family_name) VALUES($1,'Nama direktori kini')", [familyId]);
    await pool.query('INSERT INTO "group"(id,group_name,is_active) VALUES($1,\'Grup arsip uji\',false)', [groupId]);
    await pool.query(`INSERT INTO absensi_sesi(id,group_id,tanggal_wib,sesi_ke_hari_ini,dihitung,dibuat_oleh_profile_id,policy_snapshot)
      VALUES($1,$2,'2037-07-01',1,true,$3,$4::jsonb)`, [sessionId,groupId,father,policy]);
    await pool.query(`INSERT INTO absensi(sesi_id,profile_id,nama_peserta,participant_kind,family_id,is_masuk)
      VALUES ($1,$2,'Anak A','child',$5,true),($1,$3,'Anak B','child',$5,false),($1,$4,'Ayah saat sesi','teacher',NULL,false)`,
      [sessionId, first, second, father, familyId]);
    await pool.query(`INSERT INTO absensi_family_link(sesi_id,child_profile_id,companion_profile_id,family_id,family_role)
      VALUES ($1,$2,$4,$5,'Ayah'),($1,$3,$4,$5,'Ayah')`, [sessionId,first,second,father,familyId]);
    await pool.query("INSERT INTO absensi_guest(sesi_id,child_profile_id,nama) VALUES($1,$2,'Tamu sintetis')", [sessionId,first]);
    const [session] = await countedMeetings(groupId,"2037-S2");
    assert.equal(session.entries.length, 3);
    const report = semesterReport([session]);
    assert.deepEqual(report.families.map(row => [row.child, row.parents[0].name, row.parents[0].status, row.guest]), [
      ["Anak A","Ayah saat sesi","Tidak hadir","Tamu sintetis"], ["Anak B","Ayah saat sesi","Tidak hadir",null],
    ]);
    assert.equal(report.sections.find(section => section.key === "teacher")!.matrix.columns[0].total, 1);
    assert.equal(report.sections.find(section => section.key === "child")!.matrix.columns[0].attended, 1);
  } finally {
    await pool.query("DELETE FROM absensi_guest WHERE sesi_id=$1", [sessionId]);
    await pool.query("DELETE FROM absensi_family_link WHERE sesi_id=$1", [sessionId]);
    await pool.query("DELETE FROM absensi WHERE sesi_id=$1", [sessionId]);
    await pool.query("DELETE FROM absensi_sesi WHERE id=$1", [sessionId]);
    await pool.query('DELETE FROM "group" WHERE id=$1', [groupId]);
    await pool.query("DELETE FROM family WHERE id=$1", [familyId]);
    await pool.query("DELETE FROM profile WHERE id=ANY($1::uuid[])", [profiles]);
  }
});
