import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { pool } from "../../src/hr/db";
import { readSession, saveAttendance, startSession, wibDate } from "../../src/lib/member-attendance";
import { requireTestDatabase } from "../family/test-database";

test("satu daftar keluarga per sesi, koreksi pendamping bersama, perpindahan tipe dan riwayat", async () => {
  await requireTestDatabase(pool);
  const group = randomUUID(), family = randomUUID();
  const balita = randomUUID(), small = randomUUID(), adult = randomUUID();
  const father = randomUUID(), mother = randomUUID(), child = randomUUID(), sibling = randomUUID(), other = randomUUID();
  const people = [father,mother,child,sibling,other], types = [balita,small,adult];
  const input = {expectedDate:wibDate(),expectedCount:0,counted:true,name:""};
  const read = (id:string) => readSession(father,id);
  try {
    await pool.query("insert into group_type(id) select unnest($1::uuid[])", [types]);
    await pool.query(`insert into group_type_attendance_policy(type_id,include_officers,split_officers,track_companions,child_class,version)
      values($1,true,true,true,true,1),($2,true,true,false,true,1)`, [balita,small]);
    await pool.query('insert into "group"(id,group_type_id,is_active) values($1,$2,true)', [group,balita]);
    await pool.query("insert into family(id) values($1)", [family]);
    await pool.query("insert into profile(id,full_name) values($1,'Ayah uji'),($2,'Ibu uji'),($3,'Anak A'),($4,'Anak B'),($5,'Anak C')", people);
    await pool.query("update profile set is_role_child=true where id=any($1::uuid[])", [[child,sibling,other]]);
    await pool.query("insert into profile_family(profile_id,family_id,family_role_name) values($1,$5,'Ayah'),($2,$5,'Ibu'),($3,$5,'Anak'),($4,$5,'Anak')",
      [father,mother,child,sibling,family]);
    await pool.query(`insert into profile_group(profile_id,group_id,status,is_anggota,is_pengurus,is_pendamping)
      values($1,$6,'Aktif',true,true,true),($2,$6,'Aktif',false,false,true),
      ($3,$6,'Cuti',true,false,false),($4,$6,'Lulus',true,false,false),($5,$6,'Nonaktif',true,false,false)`, [...people,group]);
    await assert.rejects(startSession(father,group,input), /belum memiliki anak/);
    await pool.query("update profile_group set status='Aktif' where group_id=$1 and profile_id=any($2::uuid[])", [group,[child,sibling,other]]);
    const session = await startSession(father,group,input);
    let snapshot = await read(session);
    assert.equal(snapshot.entries.length,5);
    assert.equal(snapshot.links.length,4);
    assert.equal(snapshot.entries.find(row => row.profileId === father)?.kind,"teacher");
    assert.equal(snapshot.entries.find(row => row.profileId === mother)?.kind,"companion");
    assert.equal(snapshot.entries.find(row => row.profileId === other)?.familyId,null);
    assert.equal(snapshot.session.policy?.typeId,balita);
    await assert.rejects(readSession(mother,session), /pengurus aktif/);
    await assert.rejects(saveAttendance(mother,session,[]), /pengurus aktif/);
    const guest = (childProfileId:string,childVersion:number,name:string|null,confirmCorrection=false) =>
      ({childProfileId,childVersion,name,confirmCorrection});
    const mark = (profileId:string,version:number,present:boolean) => ({profileId,version,present});
    await assert.rejects(saveAttendance(father,session,[],[guest(child,0,"Tamu")]), /hanya dicatat/);
    await assert.rejects(saveAttendance(father,session,[mark(other,0,true)],[guest(other,0,"Tamu")]), /belum terverifikasi/);
    await assert.rejects(saveAttendance(father,session,[],[guest(child,0,"Tamu A"),guest(child,0,"Tamu B")]), /versi pendamping/);
    await saveAttendance(father,session,[mark(mother,0,true)]);
    assert.equal((await read(session)).entries.find(row => row.profileId === child)?.present,null);
    await assert.rejects(saveAttendance(father,session,[mark(child,0,true)],[guest(child,0,"Tamu")]), /hanya dicatat/);
    await saveAttendance(father,session,[mark(mother,1,false),mark(child,0,true),mark(sibling,0,true)],
      [guest(child,0,"Tamu A"),guest(sibling,0,"Tamu B")]);
    snapshot = await read(session);
    assert.equal(snapshot.session.guestCount,2);
    assert.equal(snapshot.entries.find(row => row.profileId === child)?.version,2);
    await assert.rejects(saveAttendance(father,session,[mark(father,0,true)],[guest(child,2,null,true)]), /Anak B/);
    await assert.rejects(saveAttendance(father,session,[mark(father,0,true)],[guest(child,2,null)]), /Konfirmasikan/);
    assert.equal((await read(session)).session.guestCount,2);
    await saveAttendance(father,session,[mark(father,0,true)],[guest(child,2,null,true),guest(sibling,2,null,true)]);
    await assert.rejects(saveAttendance(father,session,[],[guest(child,2,"Ulang")]), /berubah/);
    await saveAttendance(father,session,[mark(father,1,false)]);
    const competing = await Promise.allSettled([
      saveAttendance(father,session,[],[guest(child,3,"Tamu baru")]),
      saveAttendance(father,session,[],[guest(child,3,"Tamu lain")]),
    ]);
    assert.equal(competing.filter(result => result.status === "fulfilled").length,1);
    await assert.rejects(saveAttendance(father,session,[mark(child,4,false)]), /Anak A/);
    await saveAttendance(father,session,[mark(child,4,false)],[guest(child,4,null,true)]);
    assert.equal((await read(session)).session.guestCount,0);

    await pool.query('update "group" set group_type_id=$1 where id=$2', [small,group]);
    const next = await startSession(father,group,{...input,expectedCount:1});
    snapshot = await read(next);
    assert.equal(snapshot.links.length,0);
    assert.equal(snapshot.entries.filter(row => row.kind === "child").length,3);
    assert.equal(snapshot.entries.filter(row => row.kind === "teacher").length,1);
    assert.ok(!snapshot.entries.some(row => row.profileId === mother));
    await assert.rejects(saveAttendance(father,next,[mark(child,0,true)],[guest(child,0,"Tamu")]), /belum terverifikasi/);
    assert.equal((await read(session)).links.length,4);

    await pool.query('update "group" set group_type_id=$1 where id=$2', [adult,group]);
    const merged = await startSession(father,group,{...input,expectedCount:2});
    assert.deepEqual((await read(merged)).entries.filter(row => row.profileId === father).map(row => row.kind),["member"]);
    await pool.query("insert into group_type_attendance_policy values($1,true,true,false,false,1)", [adult]);
    const separate = await startSession(father,group,{...input,expectedCount:3});
    assert.deepEqual((await read(separate)).entries.filter(row => row.profileId === father).map(row => row.kind),["officer"]);
    assert.equal((await read(merged)).session.policy?.splitOfficers,false);

    const legacy = randomUUID();
    await pool.query(`insert into absensi_sesi(id,group_id,tanggal_wib,sesi_ke_hari_ini,dihitung,dibuat_oleh_profile_id)
      values($1,$2,'2025-12-01',1,true,$3)`, [legacy,group,father]);
    await pool.query("insert into absensi(sesi_id,profile_id,nama_peserta) values($1,$2,'Nama lama')", [legacy,child]);
    await saveAttendance(father,legacy,[mark(child,0,true)]);
    await assert.rejects(saveAttendance(father,legacy,[],[guest(child,1,"Tamu")]), /belum terverifikasi/);
    const historical = await read(legacy);
    assert.equal(historical.session.policy,null);
    assert.deepEqual(historical.entries.map(row => [row.name,row.kind,row.present]),[["Nama lama",null,true]]);
    assert.deepEqual(historical.links,[]);
  } finally {
    const scoped = "where sesi_id in (select id from absensi_sesi where group_id=$1)";
    await pool.query("delete from audit_log where actor_id=$1", [father]);
    for (const table of ["absensi_guest","absensi_family_link","absensi"]) await pool.query("delete from " + table + " " + scoped, [group]);
    await pool.query("delete from absensi_sesi where group_id=$1", [group]);
    await pool.query("delete from profile_group where group_id=$1", [group]);
    await pool.query("delete from profile_family where family_id=$1", [family]);
    await pool.query("delete from family where id=$1", [family]);
    await pool.query("delete from profile where id=any($1::uuid[])", [people]);
    await pool.query('delete from "group" where id=$1', [group]);
    await pool.query("delete from group_type_attendance_policy where type_id=any($1::uuid[])", [types]);
    await pool.query("delete from group_type where id=any($1::uuid[])", [types]);
  }
});
