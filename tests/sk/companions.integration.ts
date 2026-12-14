import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, test } from "node:test";
import { prepareOfficialPolicy } from "./official-policy-fixture";
import { pool } from "../../src/hr/db";
import { activateRegistration } from "../../src/lib/sk-activation";
import { mutateGroup } from "../../src/group-management/service";
import { applyCompanions, previewCompanions } from "../../src/group-management/companions";

const balita = "9d34d017-c04f-4d81-b670-d7ab6d2068cd";
const kecil = "bd5ba3eb-9315-4d77-9e55-f34e6cf6602c";
const adult = "1ddb619d-66dc-4cab-bd1a-5b785052af82";
before(async () => {
  const url = new URL(process.env.DATABASE_URL || "");
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.pathname.endsWith("_test"));
  assert.equal((await pool.query("SELECT current_database() AS name")).rows[0].name, url.pathname.slice(1));
});

async function group(type: string) {
  await pool.query("INSERT INTO group_type(id,group_type_name) VALUES($1,$2) ON CONFLICT(id) DO NOTHING", [type, type]);
  return (await pool.query('INSERT INTO "group"(group_name,group_type_id,is_active) VALUES($1,$2,true) RETURNING id',
    ["Kelas QA " + randomUUID(), type])).rows[0].id as string;
}
async function person(label: string) {
  return (await pool.query("INSERT INTO profile(full_name) VALUES($1) RETURNING id", [label])).rows[0].id as string;
}
async function actor() {
  const id = randomUUID();
  await pool.query("INSERT INTO auth_account(id,name,email,password_hash) VALUES($1,'QA',$2,'unused')", [id, id + "@example.test"]);
  return {id, roles: ["admin" as const]};
}
async function assignment(profileId: string, groupId: string) {
  return (await pool.query(`SELECT is_anggota IS TRUE AS member,is_pengurus IS TRUE AS officer,
    is_pendamping IS TRUE AS companion,auto_companion AS automatic,status FROM profile_group WHERE group_id=$1 AND profile_id=$2`,
    [groupId, profileId])).rows[0];
}

test("satu orang tua yang sudah mengurus kelas dan dua anak memakai satu relasi. Perbaikan akses keluarga lama tidak mengubah grup", async () => {
  const admin = await actor();
  const classId = await group(balita), adultId = await group(adult);
  const tag = randomUUID(), parentName = "Orang tua " + tag, email = tag + "@example.test";
  const parentId = await person(parentName);
  await pool.query("UPDATE profile SET profile_email=$1 WHERE id=$2", [email, parentId]);
  await pool.query("INSERT INTO profile_group(group_id,profile_id,is_pengurus,is_anggota,status) VALUES($1,$2,true,true,'Aktif')", [classId, parentId]);
  const data = {suami:{fullName:parentName,email,birthDate:"1989-06-04",groupIds:[adultId]},istri:{fullName:""},
    anak:["Satu", "Dua"].map(n => ({fullName:n + " " + tag,birthDate:"2023-09-12",groupIds:[classId]}))};
  const reg = (await pool.query("INSERT INTO registration_sk(status) VALUES('diterima') RETURNING id")).rows[0].id;
  const du = (await pool.query("INSERT INTO daftar_ulang(registration_sk_id,status,data) VALUES($1,'terisi',$2) RETURNING id",[reg,data])).rows[0].id;
  await pool.query("UPDATE profile_group SET status='Cuti' WHERE profile_id=$1 AND group_id=$2",[parentId,classId]);
  assert.equal((await activateRegistration(du,admin.id,"new"))?.issue,"group-membership");
  assert.equal((await pool.query("SELECT family_id FROM daftar_ulang WHERE id=$1",[du])).rows[0].family_id,null);
  assert.equal((await assignment(parentId,classId)).status,"Cuti");
  await pool.query("UPDATE profile_group SET status='Aktif' WHERE profile_id=$1 AND group_id=$2",[parentId,classId]);
  const attempts = await Promise.all([activateRegistration(du, admin.id, "new"), activateRegistration(du, admin.id, "new")]);
  assert.equal(attempts.filter(x => x && x.issue === null).length, 1);
  assert.deepEqual(await assignment(parentId,classId),{member:true,officer:true,companion:true,automatic:true,status:"Aktif"});
  const children = (await pool.query("SELECT profile_id FROM profile_group WHERE group_id=$1 AND profile_id<>$2 AND is_anggota AND NOT coalesce(is_pendamping,false)",[classId,parentId])).rows;
  assert.equal(children.length,2);
  // Simulate a pre-rollout assignment, then check both isolated recovery paths.
  await pool.query("UPDATE profile_group SET is_pendamping=false,auto_companion=false WHERE group_id=$1 AND profile_id=$2",[classId,parentId]);
  assert.equal((await activateRegistration(du,admin.id,"provision-active"))?.issue,null);
  assert.equal((await assignment(parentId,classId)).companion,false);
  const preview = await previewCompanions(admin,classId);
  assert.equal(preview.rows.length,2);
  assert.deepEqual(preview.pending,[parentId]);
  const denied = {id:admin.id, roles:["karyawan"]};
  assert.throws(() => previewCompanions(denied,classId));
  assert.throws(() => applyCompanions(denied,classId,preview.fingerprint));
  const results = await Promise.allSettled([applyCompanions(admin,classId,preview.fingerprint),applyCompanions(admin,classId,preview.fingerprint)]);
  assert.equal(results.filter(r => r.status==="fulfilled" && r.value===1).length,1);
  assert.equal(results.filter(r => r.status==="rejected").length,1);
  const updated = await previewCompanions(admin,classId);
  assert.equal(await applyCompanions(admin,classId,updated.fingerprint),0);
  assert.equal((await pool.query("SELECT count(*)::int AS n FROM group_history WHERE group_id=$1 AND action='reconcileCompanion'",[classId])).rows[0].n,1);
  // One sibling still attends. Only the final departure releases the automatic role.
  await mutateGroup(admin,{action:"setStatus",groupId:classId,profileId:children[0].profile_id,status:"Cuti"});
  assert.equal((await assignment(parentId,classId)).companion,true);
  await mutateGroup(admin,{action:"moveMember",groupId:classId,profileId:children[1].profile_id,destinationId:await group(kecil)});
  assert.deepEqual(await assignment(parentId,classId),{member:true,officer:true,companion:false,automatic:false,status:"Aktif"});
});

test("rekonsiliasi menampilkan keluarga ambigu atau belum aktif, dan menjaga penugasan manual saat tipe berubah", async () => {
  const admin = await actor(), classId = await group(balita);
  await group(kecil);
  const familyId = (await pool.query("INSERT INTO family(family_name) VALUES('Keluarga QA') RETURNING id")).rows[0].id;
  const child = await person("Anak QA"), parent = await person("Ibu QA");
  await pool.query("INSERT INTO profile_family(profile_id,family_id,family_role_name) VALUES($1,$3,'Anak'),($2,$3,'Ibu')", [child,parent,familyId]);
  await pool.query("INSERT INTO profile_group(group_id,profile_id,status,is_anggota) VALUES($1,$2,'Aktif',true)",[classId,child]);
  let preview = await previewCompanions(admin,classId);
  assert.equal(preview.rows[0].decision,"Periksa aktivasi keluarga");
  assert.equal(preview.pending.length,0);
  const reg = (await pool.query("INSERT INTO registration_sk(status) VALUES('diterima') RETURNING id")).rows[0].id;
  await pool.query("INSERT INTO daftar_ulang(registration_sk_id,family_id,status) VALUES($1,$2,'aktif')",[reg,familyId]);
  preview = await previewCompanions(admin,classId);
  assert.deepEqual(preview.pending,[parent]);
  const ambiguousParent = await person("Ibu kedua QA");
  await pool.query("INSERT INTO profile_family(profile_id,family_id,family_role_name) VALUES($1,$2,'Ibu')",[ambiguousParent,familyId]);
  await assert.rejects(() => applyCompanions(admin,classId,preview.fingerprint),/Data berubah/);
  assert.equal((await previewCompanions(admin,classId)).rows[0].decision,"Periksa relasi anak dan orang tua");
  assert.equal(await assignment(parent,classId),undefined);
  await pool.query("DELETE FROM profile_family WHERE profile_id=$1 AND family_id=$2",[ambiguousParent,familyId]);
  await pool.query("INSERT INTO profile_role(profile_id,role_code) VALUES($1,'anak')",[parent]);
  assert.equal((await previewCompanions(admin,classId)).rows[0].decision,"Periksa relasi anak dan orang tua");
  await pool.query("DELETE FROM profile_role WHERE profile_id=$1 AND role_code='anak'",[parent]);
  await pool.query("INSERT INTO profile_group(group_id,profile_id,is_pendamping,status) VALUES($1,$2,true,'Nonaktif')",[classId,parent]);
  preview = await previewCompanions(admin,classId);
  assert.equal(preview.rows[0].decision,"Periksa status Nonaktif");
  assert.equal(preview.pending.length,0);
  await pool.query("UPDATE profile_group SET status='Aktif' WHERE group_id=$1 AND profile_id=$2",[classId,parent]);
  assert.equal((await previewCompanions(admin,classId)).rows[0].decision,"Sudah ditugaskan manual");
  await mutateGroup(admin,{action:"editGroup",groupId:classId,typeId:kecil,name:"Kelas QA " + randomUUID()});
  assert.deepEqual(await assignment(parent,classId),{member:false,officer:false,companion:true,automatic:false,status:"Aktif"});
  await assert.rejects(() => previewCompanions(admin,classId),/tidak tersedia/);
});

test("aktivasi membaca override tipe Balita yang mematikan pendamping", async () => {
  const admin = await actor();
  const classId = await group(balita), adultId = await group(adult);
  const fixture = await prepareOfficialPolicy(pool, balita, admin.id);
  try {
    // Configure the fixture directly; tests of the Admin mutation cover cleanup separately.
    await pool.query(`INSERT INTO group_type_attendance_policy(type_id,child_class,track_companions,include_officers,split_officers,version)
      VALUES($1,true,false,true,true,1) ON CONFLICT(type_id) DO UPDATE SET track_companions=false,
        version=group_type_attendance_policy.version+1`,[balita]);
    const tag = randomUUID(), email = tag + "@example.test";
    const data = {suami:{fullName:"Ayah " + tag,email,birthDate:"1987-04-21",groupIds:[adultId]},istri:{fullName:""},
      anak:[{fullName:"Anak " + tag,birthDate:"2023-05-19",groupIds:[classId]}]};
    const reg = (await pool.query("INSERT INTO registration_sk(status) VALUES('diterima') RETURNING id")).rows[0].id;
    const du = (await pool.query("INSERT INTO daftar_ulang(registration_sk_id,status,data) VALUES($1,'terisi',$2) RETURNING id",[reg,data])).rows[0].id;
    assert.equal((await activateRegistration(du,admin.id,"new"))?.issue,null);
    const parentId = (await pool.query("SELECT id FROM profile WHERE profile_email=$1",[email])).rows[0].id;
    assert.equal((await assignment(parentId,adultId)).member,true);
    assert.equal(await assignment(parentId,classId),undefined);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM profile_group WHERE group_id=$1 AND is_anggota",[classId])).rows[0].n,1);
    await assert.rejects(() => previewCompanions(admin,classId),/tidak tersedia/);
  } finally {
    await fixture.restore();
  }
});
