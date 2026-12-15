import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { test } from "node:test";
import { pool } from "../../src/hr/db";
import { hashPassword, verifyPassword } from "../../src/lib/password";
import { initialMemberPassword } from "../../src/lib/member-password";
import { activateRegistration } from "../../src/lib/sk-activation";

const parentType = "1ddb619d-66dc-4cab-bd1a-5b785052af82"; // KTB Kelompok
const kbkType = "ffe8e24c-d752-4cba-8a2f-0e3c4b126797";
const childType = "9d34d017-c04f-4d81-b670-d7ab6d2068cd"; // SK Anak Balita
async function makeGroups(type: string, names: string[]) {
  await pool.query("INSERT INTO group_type(id, group_type_name) VALUES($1,$2) ON CONFLICT(id) DO NOTHING",
    [type, type === parentType ? "KTB Kelompok" : type === kbkType ? "KBK 1" : "SK Anak Balita"]);
  const ids: string[] = [];
  for (const label of names) {
    const { rows: [group] } = await pool.query('INSERT INTO "group"(group_name,is_active,group_type_id) VALUES($1,true,$2) RETURNING id', [label, type]);
    ids.push(group.id);
  }
  return ids;
}

test("keluarga baru dan lama memperoleh grup per orang, termasuk anak kedua dan saat aktivasi serentak", async () => {
  assert.ok(new URL(process.env.DATABASE_URL || "").pathname.endsWith("_test"));
  const tag = randomUUID();
  const [fatherGroup, motherGroup] = await makeGroups(parentType, ["Ayah", "Ibu"]);
  const [mixed] = await makeGroups(kbkType, ["Orang tua"]);
  const [childOne, childTwo, childExtra] = await makeGroups(childType, ["Anak 1", "Anak 2", "Tambahan"]);
  const { rows: [actor] } = await pool.query("INSERT INTO auth_account(email,name,password_hash) VALUES($1,'Penguji','unused') RETURNING id", [tag+"@example.test"]);
  const person = (name: string) => ({fullName: name+" "+tag, hp: "", email: name.toLowerCase()+"-"+tag+"@example.test", birthDate: "1990-01-01"});
  const dad = {...person("Ayah"), hp: "081" + randomInt(100000000, 999999999), groupIds: [fatherGroup, mixed, mixed.toUpperCase()]};
  const mom = {...person("Ibu"), groupIds: [motherGroup]};
  async function registration(names: string[], hp: string, familyUpdate = false) {
    const {rows: [reg]} = await pool.query("INSERT INTO registration_sk(status) VALUES('diterima') RETURNING id");
    const anak = names.map(fullName => ({
      fullName, birthDate: "2022-01-01", persembahan: familyUpdate ? "20000" : "10000",
      groupIds: fullName === "Satu" ? (familyUpdate ? [childOne, childExtra] : [childOne]) : [childTwo],
    }));
    const data = {suami: {...dad, hp}, istri: familyUpdate ? {...mom, groupIds: [motherGroup, mixed]} : mom, anak};
    const {rows: [du]} = await pool.query("INSERT INTO daftar_ulang(registration_sk_id,status,data) VALUES($1,'terisi',$2) RETURNING id", [reg.id, data]);
    return du.id as string;
  }
  const run = (id: string, choice = "") => activateRegistration(id, actor.id, choice);
  const first = await registration(["Satu"], dad.hp);
  assert.equal((await run(first))?.issue, "review");
  assert.equal((await run(first, "new"))?.issue, null);
  const {rows: [family]} = await pool.query("SELECT family_id AS id FROM daftar_ulang WHERE id=$1", [first]);
  const members = async () => (await pool.query(
    "SELECT p.id,p.full_name AS name,pf.family_role_name AS role FROM profile p JOIN profile_family pf ON p.id=pf.profile_id WHERE pf.family_id=$1 ORDER BY p.id", [family.id])).rows;
  const groupIds = async (profileId: string) => (await pool.query(
    "SELECT group_id FROM profile_group WHERE profile_id=$1 AND is_anggota ORDER BY group_id", [profileId])).rows.map(x => x.group_id);
  const companionIds = async (profileId: string) => (await pool.query(
    "SELECT group_id FROM profile_group WHERE profile_id=$1 AND is_pendamping AND auto_companion AND status='Aktif' ORDER BY group_id", [profileId])).rows.map(row => row.group_id);
  const original = await members();
  assert.equal(original.length, 3);
  const dadId = original.find(p => p.role === "Ayah")!.id;
  const momId = original.find(p => p.role === "Ibu")!.id;
  const firstChildId = original.find(p => p.role === "Anak")!.id;
  assert.deepEqual(await groupIds(dadId), [fatherGroup, mixed].sort());
  assert.deepEqual(await groupIds(momId), [motherGroup]);
  assert.deepEqual(await groupIds(firstChildId), [childOne]);
  for (const parent of [dadId, momId]) assert.deepEqual(await companionIds(parent), [childOne]);
  await pool.query("UPDATE profile_group SET is_anggota=false,is_pendamping=true,is_pengurus=true WHERE profile_id=$1 AND group_id=$2", [dadId, fatherGroup]);

  // Two KTB groups are rejected on first activation. A repeat application cannot change the parents' groups.
  const conflict = await registration(["Batal"], dad.hp);
  await pool.query("UPDATE daftar_ulang SET data=jsonb_set(data,'{suami,groupIds}',$2::jsonb) WHERE id=$1",
    [conflict, JSON.stringify([fatherGroup,motherGroup])]);
  const originalDu = await pool.query("SELECT data FROM daftar_ulang WHERE id=$1", [conflict]);
  const candidate = originalDu.rows[0].data;
  candidate.suami = {...person("Baru"), groupIds: [fatherGroup, motherGroup]};
  candidate.istri = {fullName: ""};
  await pool.query("UPDATE daftar_ulang SET data=$2 WHERE id=$1", [conflict, candidate]);
  assert.equal((await run(conflict, "new"))?.issue, "ktb-membership");
  assert.deepEqual(await members(), original);
  assert.equal((await pool.query("SELECT 1 FROM profile_group WHERE profile_id=$1 AND group_id=$2",[dadId,motherGroup])).rowCount,0);
  const accounts = async () => (await pool.query("SELECT id,profile_id,password_hash,must_change_password FROM auth_account WHERE profile_id=ANY($1::uuid[]) ORDER BY id", [[dadId, momId]])).rows;
  const before = await accounts();
  const second = await registration(["Satu", "Dua"], "+62 " + dad.hp.slice(1, 5) + "-" + dad.hp.slice(5), true);
  assert.equal((await run(second, "auto:" + randomUUID()))?.issue, "review");
  const results = await Promise.all([run(second, "auto:" + family.id), run(second, "auto:" + family.id)]);
  assert.equal(results.filter(r => r && !r.issue).length, 1);
  let current = await members();
  assert.equal(current.length, 4);
  assert.deepEqual(current.filter(r => r.role !== "Anak"), original.filter(r => r.role !== "Anak"));
  assert.deepEqual(await accounts(), before);
  assert.deepEqual(await groupIds(dadId), [mixed]);
  assert.deepEqual(await groupIds(momId), [motherGroup]);
  assert.deepEqual(await groupIds(firstChildId), [childOne, childExtra].sort());
  for (const parent of [dadId, momId]) assert.deepEqual(await companionIds(parent), [childOne, childExtra, childTwo].sort());
  assert.deepEqual(await groupIds(current.find(k => k.name === "Dua")!.id), [childTwo]);
  assert.deepEqual((await pool.query("SELECT is_anggota,is_pendamping,is_pengurus,status FROM profile_group WHERE profile_id=$1 AND group_id=$2",
    [dadId, fatherGroup])).rows, [{ is_anggota: false, is_pendamping: true, is_pengurus: true, status: "Aktif" }]);
  assert.deepEqual((await pool.query("SELECT jumlah_komitmen_persembahan FROM persembahan WHERE profile_id=$1", [firstChildId])).rows,
    [{jumlah_komitmen_persembahan: 10000}]);

  const third = await registration(["Tiga"], "");
  assert.equal((await run(third, "new"))?.issue, "review");
  assert.equal((await run(third, family.id))?.issue, null);
  current = await members();
  assert.equal(current.length, 5);
  assert.equal(current.filter(r => r.role === "Anak").length, 3);

  const duplicate = await registration(["Satu","Satu"], dad.hp);
  assert.equal((await run(duplicate, family.id))?.issue, "child");
  for (const status of ["Cuti", "Lulus", "Nonaktif"]) {
    await pool.query("UPDATE profile_group SET status=$3,is_anggota=false WHERE profile_id=$1 AND group_id=$2", [momId, childTwo, status]);
    const blocked = await registration(["Ditahan"], dad.hp);
    assert.equal((await run(blocked, family.id))?.issue, "group-membership");
    assert.deepEqual(await members(), current);
    assert.deepEqual((await pool.query("SELECT status,is_anggota FROM profile_group WHERE profile_id=$1 AND group_id=$2", [momId, childTwo])).rows,
      [{ status, is_anggota: false }]);
    assert.deepEqual((await pool.query("SELECT status,family_id FROM daftar_ulang WHERE id=$1", [blocked])).rows, [{status: "terisi", family_id: null}]);
  }

  // A historical family can contain duplicate child profiles. A matching name and date must resolve once.
  const { rows: [copy] } = await pool.query("INSERT INTO profile(full_name,birthday,is_role_child) VALUES('Satu','2022-01-01',true) RETURNING id");
  await pool.query("INSERT INTO profile_family(profile_id,family_id,family_role_name) VALUES($1,$2,'Anak')", [copy.id, family.id]);
  const ambiguous = await registration(["Satu"], dad.hp);
  assert.equal((await run(ambiguous, family.id))?.issue, "child");
  assert.deepEqual(await groupIds(copy.id), []);
});

test("panel meminta tinjau ulang jika isian atau pilihan grup berubah sebelum disimpan", async () => {
  assert.ok(new URL(process.env.DATABASE_URL || "").pathname.endsWith("_test"));
  const tag = randomUUID();
  const [groupID] = await makeGroups(parentType, ["Grup QA " + tag]);
  const [wrongType] = await makeGroups(childType, ["Grup Anak QA"]);
  await pool.query('UPDATE "group" SET is_active=false WHERE id=$1', [groupID]);
  const dad = { fullName: "Ayah " + tag, email: tag + "@example.test", birthDate: "1991-02-03" };
  const data = { suami: dad, istri: { fullName: "" }, anak: [] };
  const { rows: [actor] } = await pool.query("INSERT INTO auth_account(email,name,password_hash) VALUES($1,'Penguji','unused') RETURNING id", ["bpe-" + dad.email]);
  const { rows: [reg] } = await pool.query("INSERT INTO registration_sk(status) VALUES('diterima') RETURNING id");
  const filledAt = "2026-01-08T16:04:21.000Z";
  const { rows: [du] } = await pool.query(
    "INSERT INTO daftar_ulang(registration_sk_id,status,data,filled_at) VALUES($1,'terisi',$2,$3) RETURNING id",
    [reg.id, data, filledAt]);
  const submit = (time: string, family = "new") => activateRegistration(du.id, actor.id, family, time);
  assert.equal((await submit("2026-01-08T15:58:42.000Z"))?.issue, "data-changed");
  assert.equal((await submit(filledAt, "auto:" + randomUUID()))?.issue, "review");
  assert.equal((await submit(filledAt))?.issue, "groups-missing");
  for (const ids of [["not-a-uuid"], [randomUUID()], [wrongType], [groupID]]) {
    await pool.query("UPDATE daftar_ulang SET data=jsonb_set(data,'{suami,groupIds}',$2) WHERE id=$1", [du.id, JSON.stringify(ids)]);
    assert.equal((await submit(filledAt))?.issue, "group");
  }
  const current = (await pool.query("SELECT status,family_id FROM daftar_ulang WHERE id=$1", [du.id])).rows[0];
  assert.deepEqual(current, { status: "terisi", family_id: null });
  assert.equal((await pool.query("SELECT id FROM auth_account WHERE email=$1", [dad.email])).rowCount, 0);
  await pool.query('UPDATE "group" SET is_active=true WHERE id=$1', [groupID]);
  assert.equal((await submit(filledAt))?.issue, null);
  const member = (await pool.query("SELECT pg.status FROM profile_group pg JOIN profile p ON p.id=pg.profile_id WHERE pg.group_id=$1 AND p.profile_email=$2", [groupID, dad.email])).rows;
  assert.deepEqual(member, [{ status: "Aktif" }]);
});


test("format tanggal awal memvalidasi tanggal kalender", () => {
  assert.equal(initialMemberPassword("1999-01-30"), "01-30-1999");
  assert.equal(initialMemberPassword("1992-02-29"), "02-29-1992");
  for (const value of ["", "1993-02-29", "2000-13-01", "2999-01-01"]) assert.equal(initialMemberPassword(value), null);
});

test("akun orang tua unik, pemakaian ulang akun pegawai, aktivasi keluarga lama dan rollback konflik", async () => {
  assert.ok(new URL(process.env.DATABASE_URL || "").pathname.endsWith("_test"));
  const tag = randomUUID();
  const [groupID] = await makeGroups(parentType, ["Grup SK"]);
  const [childGroup] = await makeGroups(childType, ["Grup Anak SK"]);
  const father = { fullName: "Petugas "+tag, email: tag+"a@example.test", birthDate: "1992-02-29", groupIds: [groupID] };
  const mother = { fullName: "Anggota "+tag, email: tag+"b@example.test", birthDate: "1991-12-04", groupIds: [groupID] };
  const hash = hashPassword(randomUUID());
  const staff = (await pool.query("INSERT INTO profile(full_name,profile_email) VALUES($1,$2) RETURNING id", [father.fullName, father.email])).rows[0];
  const account = (await pool.query("INSERT INTO auth_account(name,email,password_hash,profile_id) VALUES($1,$2,$3,$4) RETURNING id",
    [father.fullName,father.email,hash,staff.id])).rows[0];
  await pool.query("INSERT INTO profile_role(profile_id,role_code) VALUES($1,'karyawan')",[staff.id]);
  const data = {suami:{...father,email:father.email.toUpperCase()},istri:mother,anak:[{fullName:"Anak "+tag, birthDate:"2020-01-03", email:father.email, groupIds:[childGroup]}]};
  async function make(record: typeof data) {
    const reg = (await pool.query("INSERT INTO registration_sk(status) VALUES('diterima') RETURNING id")).rows[0];
    return (await pool.query("INSERT INTO daftar_ulang(registration_sk_id,status,data) VALUES($1,'terisi',$2) RETURNING id",[reg.id,record])).rows[0].id;
  }
  const run = (id:string,choice="new") => activateRegistration(id,account.id,choice);
  const original = await make(data);
  assert.equal((await run(original))?.issue,null);
  const readAccount = async (mail:string) => (await pool.query("SELECT id,profile_id,password_hash,must_change_password,roles FROM auth_account WHERE email=$1",[mail])).rows[0];
  const retained = await readAccount(father.email);
  assert.equal(retained.id,account.id);
  assert.equal(retained.profile_id,staff.id);
  assert.equal(retained.password_hash,hash);
  assert.equal(retained.must_change_password,false);
  const roles = (await pool.query("SELECT role_code FROM profile_role WHERE profile_id=$1 ORDER BY role_code",[staff.id])).rows.map(r=>r.role_code);
  assert.deepEqual(roles,["anggota","karyawan"]);
  const created = await readAccount(mother.email);
  assert.ok(created.must_change_password && verifyPassword("12-04-1991",created.password_hash));
  assert.equal((await pool.query("SELECT count(*)::int AS n FROM profile WHERE lower(trim(profile_email))=$1",[father.email])).rows[0].n,1);
  assert.equal((await pool.query("SELECT count(*)::int AS n FROM auth_account WHERE name=$1",[data.anak[0].fullName])).rows[0].n,0);
  assert.equal((await run(original,"provision-active"))?.issue,null);
  assert.deepEqual(await readAccount(mother.email),created);
  await pool.query("UPDATE daftar_ulang SET data=jsonb_set(data,'{suami,email}',to_jsonb(''::text)) WHERE id=$1",[original]);
  assert.equal((await run(original,"provision-active"))?.issue,null);
  // A pre-upgrade active household may have no per-person selections or login.
  await pool.query("UPDATE daftar_ulang SET data=data #- '{suami,groupIds}' #- '{istri,groupIds}' #- '{anak,0,groupIds}' WHERE id=$1",[original]);
  await pool.query("UPDATE profile_group SET status='Nonaktif' WHERE profile_id=$1 AND group_id=$2",[staff.id,groupID]);
  await pool.query("DELETE FROM auth_account WHERE id=$1",[created.id]);
  assert.equal((await run(original,"provision-active"))?.issue,null);
  assert.equal((await readAccount(mother.email)).profile_id,created.profile_id);
  assert.deepEqual((await pool.query("SELECT status FROM profile_group WHERE profile_id=$1 AND group_id=$2",[staff.id,groupID])).rows,[{status:"Nonaktif"}]);

  const otherDad = {...father,fullName:"Nama baru "+tag,email:tag+"c@example.test"};
  const conflict = await make({...data,suami:otherDad,istri:{...mother,email:father.email}});
  assert.equal((await run(conflict))?.issue,"identity");
  assert.equal(await readAccount(otherDad.email),undefined);
  assert.equal((await pool.query("SELECT status FROM daftar_ulang WHERE id=$1",[conflict])).rows[0].status,"terisi");
  const shared = await make({...data,suami:otherDad,istri:{...mother,email:otherDad.email}});
  assert.equal((await run(shared))?.issue,"shared-email");
  assert.equal(await readAccount(otherDad.email),undefined);
});
