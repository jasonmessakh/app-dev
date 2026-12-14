import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import JSZip from "jszip";
import type { Role } from "../../src/db/schema-auth";
import { GroupError, mutateGroup } from "../../src/group-management/service";
import { pool } from "../../src/hr/db";
import { AttendanceError, listManagedGroups, readSession, startSession, wibDate } from "../../src/lib/member-attendance";
import { listGroups, listHistory, listTypes, listTypesWithPolicy, searchProfiles } from "../../src/group-management/queries";
import { countedMeetings, reportOptions } from "../../src/member-attendance/report-data";
import { semesterMatrix } from "../../src/member-attendance/report";
import { semesterWorkbook } from "../../src/member-attendance/report-xlsx";
import { prepareOfficialPolicy } from "./official-policy-fixture";

const reason = "Perubahan untuk pengujian integrasi.";
const admin = { id: randomUUID(), roles: ["admin"] as Role[] };
const bpe = { id: randomUUID(), roles: ["karyawan"] as Role[] };
type Input = Parameters<typeof mutateGroup>[1];

before(async () => {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname) && url.pathname.endsWith("_test"),
    "Gunakan database PostgreSQL lokal berakhiran _test.");
  for (const actor of [admin, bpe]) {
    await pool.query(`INSERT INTO auth_account(id,email,name,password_hash,roles)
      VALUES($1,$2,'Petugas Uji','test',$3::jsonb)`,
      [actor.id, actor.id + "@example.invalid", JSON.stringify(actor.roles)]);
  }
});

after(async () => { await pool.end(); });

async function profile() {
  return (await pool.query<{id:string}>("INSERT INTO profile(full_name) VALUES('Profil Uji') RETURNING id")).rows[0].id;
}

async function groupType() {
  const name = "Tipe Uji " + randomUUID();
  await mutateGroup(admin, { action: "createType", name, reason });
  return (await pool.query<{id:string}>("SELECT id FROM group_type WHERE group_type_name=$1", [name])).rows[0].id;
}

async function group(typeId: string) {
  const name = "Grup Uji " + randomUUID();
  await mutateGroup(admin, { action: "createGroup", name, typeId, reason });
  return (await pool.query<{id:string}>('SELECT id FROM "group" WHERE group_name=$1', [name])).rows[0].id;
}

async function membership(groupId: string, profileId: string) {
  return (await pool.query<{is_anggota:boolean;is_pengurus:boolean;status:string}>(
    "SELECT is_anggota,is_pengurus,status FROM profile_group WHERE group_id=$1 AND profile_id=$2",
    [groupId, profileId])).rows;
}

async function addMember(groupId: string, profileId: string) {
  await mutateGroup(bpe, { action: "addMember", groupId, profileId, reason });
}

async function assignOfficer(groupId: string, profileId: string) {
  await addMember(groupId, profileId);
  await mutateGroup(admin, { action: "setOfficer", groupId, profileId, active: true, reason });
}

test("Pencarian profil mengurutkan seluruh hasil sebelum batas 50", async () => {
  const prefix = "Urut-" + randomUUID() + "-";
  await pool.query("INSERT INTO profile(full_name) SELECT $1::text || lpad(n::text,2,'0') FROM generate_series(1,55) n", [prefix]);
  try {
    const results = await searchProfiles(prefix, { key: "name", dir: "desc" });
    assert.equal(results.length, 50);
    assert.equal(results[0].name, prefix + "55");
    assert.equal(results[49].name, prefix + "06");
    assert.equal((await searchProfiles(prefix))[0].name, prefix + "01");
  } finally {
    await pool.query("DELETE FROM profile WHERE left(full_name, length($1))=$1", [prefix]);
  }
});

test("Hak struktur dan penugasan terbatas pada Super Admin", async () => {
  const typeId = await groupType();
  const groupId = await group(typeId);
  const profileId = await profile();
  await addMember(groupId, profileId);
  const changes: Input[] = [
    {action: "createType", name: "Tipe Tambahan"},
    {action: "editType", typeId, name: "Nama Tipe Baru"},
    {action: "setTypeActive", typeId, active: false},
    {action: "createGroup", typeId, name: "Grup Tambahan"},
    {action: "editGroup", groupId, typeId, name: "Nama Grup Baru"},
    {action: "setGroupActive", groupId, active: false},
    {action: "setOfficer", groupId, profileId, active: true},
  ];
  for (const change of changes) {
    await assert.rejects(mutateGroup(bpe, {...change, reason}), GroupError);
  }
  await assert.rejects(mutateGroup({id: bpe.id, roles: ["anggota"]},
    {action: "setStatus", groupId, profileId, status: "Cuti", reason}), GroupError);
  for (const status of ["Cuti", "Lulus", "Nonaktif", "Aktif"]) {
    await mutateGroup(bpe, {action: "setStatus", groupId, profileId, status, reason});
    assert.equal((await membership(groupId, profileId))[0].status, status);
  }
});

test("Pindah anggota mempertahankan akses pengurus, grup lain, dan peserta sesi lama", async () => {
  const typeId = await groupType();
  const source = await group(typeId), destination = await group(typeId), other = await group(typeId);
  const moved = await profile(), destinationOfficer = await profile();
  await assignOfficer(source, moved);
  await assignOfficer(destination, destinationOfficer);
  await addMember(other, moved);
  const input = { expectedDate: wibDate(), expectedCount: 0, counted: true, name: "" };
  const first = await startSession(moved, source, input);
  await assert.rejects(mutateGroup(bpe, {action: "setStatus", groupId: source, profileId: moved, status: "Cuti", reason}), GroupError);
  await assert.rejects(mutateGroup(bpe, {action: "moveMember", groupId: source, profileId: moved, destinationId: destination,
    endOfficer: true, confirmLast: true, reason}), GroupError);
  assert.equal((await membership(destination, moved)).length, 0);
  await mutateGroup(bpe, {action: "moveMember", groupId: source, profileId: moved, destinationId: destination, reason});

  assert.deepEqual((await membership(source, moved))[0], {is_anggota: false, is_pengurus: true, status: "Aktif"});
  assert.equal((await membership(other, moved))[0].is_anggota, true);
  assert.deepEqual((await listManagedGroups(moved)).map(g => g.id), [source]);
  assert.ok((await readSession(moved, first)).entries.some(row => row.profileId === moved));
  const next = await startSession(destinationOfficer, destination, input);
  assert.ok((await readSession(destinationOfficer, next)).entries.some(row => row.profileId === moved));

  const history = await pool.query("SELECT actor_id, reason FROM group_history WHERE group_id=$1 AND profile_id=$2", [source, moved]);
  assert.ok(history.rows.some(row => row.actor_id === bpe.id && row.reason === reason));
  await assert.rejects(mutateGroup(admin, {action: "setOfficer", groupId: source, profileId: moved, active: false, reason}), GroupError);
  await mutateGroup(admin, {action: "setOfficer", groupId: source, profileId: moved, active: false, confirmLast: true, reason});
  assert.equal((await listManagedGroups(moved)).length, 0);
});

test("Tipe nonaktif menjaga penempatan grup dan menolak penggunaan baru", async () => {
  const typeId = await groupType(), existing = await group(typeId);
  const other = await group(await groupType());
  await mutateGroup(admin, {action: "setTypeActive", typeId, active: false, reason});
  await assert.rejects(mutateGroup(admin, {action: "createGroup", typeId, name: "Grup tidak sah", reason}), GroupError);
  await assert.rejects(mutateGroup(admin, {action: "editGroup", groupId: other, typeId, name: "Pindah tipe", reason}), GroupError);
  await mutateGroup(admin, {action: "editGroup", groupId: existing, typeId, name: "Nama grup baru", reason});
  assert.equal((await listTypes()).find(type => type.id === typeId)?.groupCount, 1);
  assert.deepEqual((await listGroups({typeId})).map(group => [group.id, group.active]), [[existing, true]]);
  await assert.rejects(mutateGroup(admin, {action: "deleteType", typeId}), GroupError);
  await assert.rejects(pool.query("DELETE FROM group_type WHERE id=$1", [typeId]), {code: "23503"});
  await mutateGroup(admin, {action: "setTypeActive", typeId, active: true, reason});
  await group(typeId);
  assert.equal((await listGroups({typeId})).length, 2);
});

test("Arsip grup menjaga relasi acara, peserta, laporan semester, ekspor dan riwayat", async () => {
  const typeId = await groupType(), groupId = await group(typeId), leader = await profile();
  await assignOfficer(groupId, leader);
  const event = (await pool.query("INSERT INTO event(event_name) VALUES('Acara Uji') RETURNING id")).rows[0];
  await pool.query("INSERT INTO event_group(group_id,event_id) VALUES($1,$2)", [groupId, event.id]);
  await mutateGroup(admin, {action: "setTypeActive", typeId, active: false, reason});
  const session = await startSession(leader, groupId, {expectedDate: wibDate(), expectedCount: 0, counted: true, name: ""});
  await mutateGroup(admin, {action: "setGroupActive", groupId, active: false, reason});
  assert.deepEqual(await listManagedGroups(leader), []);
  await assert.rejects(readSession(leader, session), AttendanceError);
  await assert.rejects(startSession(leader, groupId, {expectedDate: wibDate(), expectedCount: 1, counted: true, name: ""}), AttendanceError);
  await assert.rejects(mutateGroup(admin, {action: "deleteGroup", groupId}), GroupError);
  await assert.rejects(pool.query('DELETE FROM "group" WHERE id=$1', [groupId]), {code: "23503"});
  assert.deepEqual(await membership(groupId, leader), [{is_anggota: true, is_pengurus: true, status: "Aktif"}]);
  assert.equal((await pool.query("SELECT event_id FROM event_group WHERE group_id=$1", [groupId])).rows[0].event_id, event.id);
  const archived = (await listHistory(groupId)).find(entry => entry.action === "setGroupActive");
  assert.ok(archived && archived.before.active === true && archived.after.active === false);
  const option = (await reportOptions()).find(item => item.id === groupId);
  assert.ok(option);
  const meetings = await countedMeetings(groupId, option.semester);
  assert.deepEqual(meetings.map(meeting => meeting.id), [session]);
  assert.deepEqual(meetings[0].entries.map(entry => entry.profileId), [leader]);
  const bytes = await semesterWorkbook(semesterMatrix(meetings), option.name, option.semester);
  const workbook = await JSZip.loadAsync(bytes);
  const sheet = await workbook.file("xl/worksheets/sheet1.xml")!.async("string");
  assert.match(sheet, /Profil Uji/);
  await mutateGroup(admin, {action: "setGroupActive", groupId, active: true, reason});
  assert.equal((await readSession(leader, session)).entries.length, 1);
});

test("Tujuan arsip membatalkan perpindahan dan keanggotaan tujuan yang sudah ada dipakai kembali", async () => {
  const typeId = await groupType(), source = await group(typeId), destination = await group(typeId);
  const member = await profile();
  await addMember(source, member);
  await addMember(destination, member);
  await mutateGroup(admin, {action: "setGroupActive", groupId: destination, active: false, reason});
  const move = {action: "moveMember", groupId: source, destinationId: destination, profileId: member, reason};
  await assert.rejects(mutateGroup(bpe, move), GroupError);
  assert.equal((await membership(source, member))[0].status, "Aktif");
  await mutateGroup(admin, {action: "setGroupActive", groupId: destination, active: true, reason});
  await mutateGroup(bpe, move);
  const rows = await membership(destination, member);
  assert.equal(rows.length, 1);
  assert.ok(rows[0].is_anggota && rows[0].status === "Aktif");
});

test("Dua pelepasan serentak tetap memerlukan konfirmasi untuk pengurus terakhir", async () => {
  const groupId = await group(await groupType());
  const first = await profile(), second = await profile();
  await assignOfficer(groupId, first);
  await assignOfficer(groupId, second);
  const results = await Promise.allSettled([first, second].map(profileId =>
    mutateGroup(admin, {action:"setOfficer", groupId, profileId, active:false, reason})));
  assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
  const failed = results.find(result => result.status === "rejected");
  assert.ok(failed?.status === "rejected" && failed.reason instanceof GroupError);
  const current = await pool.query("SELECT id FROM profile_group WHERE group_id=$1 AND is_pengurus AND status='Aktif'", [groupId]);
  assert.equal(current.rowCount, 1);
});

test("Aturan absensi memeriksa hak, versi, kombinasi dan ID tipe tanpa memerlukan grup", async () => {
  const typeId = await groupType();
  const action: Input = { action: "setAttendancePolicy", typeId, policyVersion: "0",
    policyClass: "regular", policyRoster: "members", reason };
  const settings = () => listTypesWithPolicy().then(rows => rows.find(row => row.id === typeId)!);
  const initial = await settings();
  assert.equal(initial.version, 0);
  assert.equal(initial.groupCount, 0);
  assert.ok(initial.includeOfficers && !initial.splitOfficers && !initial.trackCompanions && !initial.childClass);
  await assert.rejects(mutateGroup(bpe, action), GroupError);
  await assert.rejects(mutateGroup({ ...bpe, roles: ["admin"] }, action), GroupError);
  await assert.rejects(mutateGroup(admin, { ...action, policyClass: "invalid" }), GroupError);
  await assert.rejects(mutateGroup(admin, { ...action, policyVersion: "" }), GroupError);
  await assert.rejects(mutateGroup(admin, { ...action, policyRoster: "salah" }), GroupError);
  await assert.rejects(mutateGroup(admin, { ...action, typeId: randomUUID() }), GroupError);
  const results = await Promise.allSettled([
    mutateGroup(admin, action),
    mutateGroup(admin, { ...action, policyRoster: "separate" }),
  ]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  assert.ok(results.some(r => r.status === "rejected" && r.reason instanceof GroupError));
  const saved = await settings();
  assert.equal(saved.version, 1);
  const history = (await pool.query(`SELECT actor_id, before_state, after_state FROM group_history
    WHERE type_id=$1 AND action='setAttendancePolicy'`, [typeId])).rows;
  assert.equal(history.length, 1);
  assert.equal(history[0].actor_id, admin.id);
  assert.equal(history[0].before_state.version, 0);
  assert.equal(history[0].after_state.version, 1);
  await mutateGroup(admin, {action: "editType", typeId, name: "Nama baru " + randomUUID()});
  const created = await group(typeId);
  const active = (await pool.query("SELECT version,include_officers,split_officers FROM group_attendance_policy WHERE group_id=$1", [created])).rows[0];
  assert.deepEqual(active, {version: 1, include_officers: saved.includeOfficers, split_officers: saved.splitOfficers});
});

test("Super Admin dapat mengganti aturan awal tipe resmi SK Anak Kecil", async () => {
  const typeId = "bd5ba3eb-9315-4d77-9e55-f34e6cf6602c";
  const fixture = await prepareOfficialPolicy(pool, typeId, admin.id);
  try {
    const { initial } = fixture;
    if (!initial.version) assert.equal(initial.track_companions, false);
    // Keep tracking enabled when testing a database that already has an override.
    const roster = initial.include_officers ? "members" : "separate";
    await mutateGroup(admin, { action: "setAttendancePolicy", typeId, policyVersion: String(initial.version),
      policyClass: "family", policyRoster: roster, reason });
    const saved = (await listTypesWithPolicy()).find(t => t.id === typeId)!;
    assert.ok(saved.trackCompanions && saved.childClass);
    assert.equal(saved.includeOfficers, roster === "separate");
    assert.equal(saved.version, initial.version + 1);
  } finally {
    await fixture.restore();
  }
});

test("Pindah tipe atau melepas pelacakan keluarga membersihkan hanya pendamping otomatis", async () => {
  const typeId = await groupType(), regular = await groupType();
  const familyPolicy: Input = {action: "setAttendancePolicy", typeId, policyClass: "family", policyRoster: "combined", policyVersion: "0"};
  await mutateGroup(admin, familyPolicy);
  const combinedFamily = (await listTypesWithPolicy()).find(row => row.id === typeId)!;
  assert.ok(combinedFamily.childClass && combinedFamily.trackCompanions && combinedFamily.includeOfficers);
  assert.equal(combinedFamily.splitOfficers, false);
  await mutateGroup(admin, {...familyPolicy, typeId: regular, policyClass: "regular", policyRoster: "members"});
  const first = await group(typeId), second = await group(typeId);
  const auto = await profile(), manual = await profile();
  for (const gid of [first, second]) {
    await pool.query(`INSERT INTO profile_group (profile_id,group_id,is_anggota,is_pengurus,is_pendamping,auto_companion,status)
      VALUES($1,$3,true,true,true,true,'Aktif'),($2,$3,false,false,true,false,'Aktif')`, [auto, manual, gid]);
  }
  const roles = async (gid: string) => (await pool.query(`SELECT is_anggota,is_pengurus,is_pendamping,auto_companion,status
    FROM profile_group WHERE group_id=$1 ORDER BY profile_id=$2 DESC`, [gid, auto])).rows;
  const before = await roles(first);
  await mutateGroup(admin, {action: "editGroup", groupId: first, typeId: regular, name: first});
  const effective = (await pool.query("SELECT type_id,include_officers,track_companions,version FROM group_attendance_policy WHERE group_id=$1", [first])).rows[0];
  assert.deepEqual(effective, {type_id:regular, include_officers:false, track_companions:false, version:1});
  assert.deepEqual(await roles(first), [{...before[0], is_pendamping: false, auto_companion: false}, before[1]]);
  assert.deepEqual(await roles(second), before);
  await mutateGroup(admin, {...familyPolicy, policyVersion: "1", policyClass: "children"});
  assert.deepEqual(await roles(second), await roles(first));
});

test("konflik KTB ditampilkan sebagai keputusan perpindahan, perubahan tipe serta audit dibatalkan", async () => {
  const official = "1ddb619d-66dc-4cab-bd1a-5b785052af82";
  await pool.query("INSERT INTO group_type(id,group_type_name) VALUES ($1,'KTB Kelompok') ON CONFLICT(id) DO NOTHING", [official]);
  const person = await profile(), origin = await group(official), next = await group(official);
  const localType = await groupType(), ordinary = await group(localType);
  await addMember(origin, person);
  const conflict = (error: unknown) => error instanceof GroupError && error.message.includes("Pindahkan anggota");
  await assert.rejects(addMember(next,person),conflict);
  assert.deepEqual(await membership(next,person),[]);
  await addMember(ordinary,person);
  const history = await listHistory(ordinary);
  await assert.rejects(mutateGroup(admin,{action:"editGroup",groupId:ordinary,typeId:official,name:randomUUID(),reason}),conflict);
  assert.equal((await pool.query('SELECT group_type_id FROM "group" WHERE id=$1',[ordinary])).rows[0].group_type_id,localType);
  assert.deepEqual(await listHistory(ordinary),history);
  await mutateGroup(bpe,{action:"moveMember",groupId:origin,destinationId:next,profileId:person,reason});
  assert.equal((await membership(next,person))[0].is_anggota,true);
});
