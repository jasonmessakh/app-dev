import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { getFamily, getFamilyMember, listFamilies } from "../../src/family-directory/queries";
import { pool } from "../../src/hr/db";
import { requireTestDatabase } from "./test-database";

const tag = randomUUID();
const prefix = "Direktori Uji " + tag;
const families = Array.from({ length: 21 }, () => randomUUID()).sort();
const familyName = (i: number) => prefix + " " + (i === 20 ? "%_" : "Nama Sama");
const profileIds = [randomUUID(), randomUUID()];
const [child, other] = profileIds;
const statuses = ["Aktif", "Cuti", "Lulus", "Nonaktif"];
const groupIds = Array.from({ length: 5 }, () => randomUUID());
const sensitive = "Privat-" + tag;
let fixtureStarted = false;

before(async () => {
  await requireTestDatabase(pool);
  fixtureStarted = true;
  await pool.query(`INSERT INTO family(id,family_name,family_address,marriage_date)
    SELECT f.id, f.name, $3, DATE '2000-06-07' FROM unnest($1::uuid[], $2::text[]) AS f(id,name)`,
    [families, families.map((_, i) => familyName(i)), sensitive]);
  await pool.query(`INSERT INTO profile(id,full_name,birthday,is_role_child,alamat_rumah,profile_email,va_account,counter,is_maintenance)
    VALUES ($1,'Anak Uji','2011-09-08',true,$3,$3,$3,0,false), ($2,'Anak Uji','2009-10-03',true,$3,$3,$3,NULL,NULL)`, [child, other, sensitive]);
  await pool.query(`INSERT INTO profile_family(family_id,profile_id,family_role_name)
    VALUES ($1,$3,'Anak'), ($2,$3,'Anggota'), ($2,$4,'Anak'), ($1,NULL,'Anak')`,
    [families[0], families[1], child, other]);
  for (const [i, id] of groupIds.entries()) {
    await pool.query('INSERT INTO "group"(id,group_name,is_active) VALUES($1,$2,$3)',
      [id, "Kelompok " + i, i !== 2]);
    const member = i < statuses.length;
    await pool.query(`INSERT INTO profile_group(group_id,profile_id,is_anggota,is_pengurus,status)
      VALUES($1,$2,$3,$4,$5)`, [id, child, member, !member, statuses[i] ?? "Aktif"]);
  }
});

after(async () => {
  try {
    if (fixtureStarted) {
      await pool.query("DELETE FROM profile_group WHERE group_id=ANY($1::uuid[])", [groupIds]);
      await pool.query('DELETE FROM "group" WHERE id=ANY($1::uuid[])', [groupIds]);
      await pool.query("DELETE FROM profile_family WHERE family_id=ANY($1::uuid[])", [families]);
      await pool.query("DELETE FROM profile WHERE id=ANY($1::uuid[])", [profileIds]);
      await pool.query("DELETE FROM family WHERE id=ANY($1::uuid[])", [families]);
    }
  } finally {
    await pool.end();
  }
});

test("Pencarian literal, hitungan profil, nama ganda, pagination stabil dan hasil kosong", async () => {
  const first = await listFamilies(prefix.toLowerCase(), 1);
  const second = await listFamilies(prefix, 2);
  assert.equal(first.total, 21);
  assert.equal(first.pageCount, 2);
  assert.equal(first.families.length, 20);
  assert.equal(second.families.length, 1);
  assert.equal((await listFamilies(prefix, -1)).page, 1);
  assert.deepEqual((await listFamilies(prefix, 9000)).families, second.families);
  const rows = [...first.families, ...second.families];
  assert.deepEqual(rows.map(row => row.id).sort(), families);
  assert.deepEqual((await listFamilies(prefix, 1)).families, first.families);
  assert.equal(rows.find(row => row.id === families[0])?.memberCount, 1);
  assert.equal(rows.find(row => row.id === families[1])?.memberCount, 2);
  assert.equal(rows.find(row => row.id === families[2])?.memberCount, 0);
  assert.deepEqual((await listFamilies(familyName(20), 1)).families.map(row => row.id), [families[20]]);
  const empty = await listFamilies(sensitive, 1);
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.families, []);
  assert.deepEqual(Object.keys(rows[0]).sort(), ["id", "memberCount", "name"]);
});

test("Detail memakai pasangan ID keluarga dan profil, termasuk anak tanpa akun dan profil lintas keluarga", async () => {
  const family = await getFamily(families[0]);
  assert.ok(family);
  assert.deepEqual(family.members, [{ profileId: child, name: "Anak Uji", familyRole: "Anak", birthday: "2011-09-08" }]);
  assert.equal(family.address, sensitive);
  assert.equal(family.marriageDate, "2000-06-07");
  assert.deepEqual((await getFamily(families[2]))?.members, []);
  assert.equal(await getFamily("ID tidak valid"), null);
  assert.equal(await getFamily(randomUUID()), null);
  assert.equal(await getFamilyMember(families[0], other), null);
  assert.equal(await getFamilyMember(families[0], "ID tidak valid"), null);
  assert.equal(await getFamilyMember("ID tidak valid", child), null);
  const member = await getFamilyMember(families[0], child);
  assert.ok(member);
  // Compare the approved fields explicitly. New columns require a deliberate visibility decision.
  const expectedFields = `id created_at foto_profile full_name counter member_code va_account first_name last_name
    gender birthday agama profile_hp profile_email alamat_rumah relationship_status gereja pelayanan alat_musik
    lap_janji_iman user_id is_member is_konseling is_role_admin is_role_interviewer is_role_konselor
    is_role_konselor_admin is_role_child is_role_super_admin is_role_atasan1 is_role_atasan2 is_role_karyawan
    is_role_hrd is_role_finance is_janji_iman is_re_reg is_maintenance`.split(/\s+/);
  assert.deepEqual(Object.keys(member.profile).sort(), expectedFields.sort());
  assert.equal(member.profile.alamat_rumah, sensitive);
  assert.equal(member.profile.va_account, sensitive);
  assert.equal(member.profile.profile_email, sensitive);
  assert.equal(member.profile.birthday, "2011-09-08");
  assert.equal(member.profile.is_role_child, true);
  assert.equal(member.profile.is_maintenance, false);
  assert.equal(member.profile.counter, 0);
  assert.equal(member.profile.user_id, null);
  assert.equal(member.familyRole, "Anak");
  assert.equal(member.familyName, family.name);
  assert.equal(member.name, "Anak Uji");
  assert.deepEqual(member.groups, statuses.map((status, i) => ({ id: groupIds[i], name: "Kelompok " + i, active: i !== 2, status })));
  assert.equal((await getFamilyMember(families[1], child))?.familyRole, "Anggota");
  assert.deepEqual((await getFamilyMember(families[1], other))?.groups, []);
});

test("Urutan jumlah anggota diterapkan sebelum pagination dan tersimpan saat berpindah halaman", async () => {
  const descending = await listFamilies(prefix, 1, "memberCount", "desc");
  assert.deepEqual(descending.families.slice(0, 2).map(f => f.id), [families[1], families[0]]);
  const last = await listFamilies(prefix, 2, "memberCount", "asc");
  assert.deepEqual(last.families.map(f => f.id), [families[1]]);
});

test("Anggota dapat diurutkan menurut tanggal lahir dan grup menurut nama atau status", async () => {
  const ascending = await getFamily(families[1], "birthday", "asc");
  const descending = await getFamily(families[1], "birthday", "desc");
  assert.deepEqual(ascending?.members.map(p => p.profileId), [other, child]);
  assert.deepEqual(descending?.members.map(p => p.profileId), [child, other]);
  const byName = await getFamilyMember(families[0], child, "name", "desc");
  assert.deepEqual(byName?.groups.map(g => g.id), groupIds.slice(0, 4).reverse());
  const byStatus = await getFamilyMember(families[0], child, "status", "desc");
  assert.deepEqual(byStatus?.groups.map(g => g.status), [...statuses].reverse());
});
