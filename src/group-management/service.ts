import type { Role } from "../db/schema-auth";
import { transaction, type Db } from "../hr/db";
import { isKtbMembershipConflict } from "../lib/ktb-membership";
import { cleanupAutoCompanions } from "./companions";
import { policyFields, type AttendancePolicy } from "./queries";

export class GroupError extends Error { }
type Actor = { id: string; roles: Role[] };
type Change = {
  action: string; groupId?: string; typeId?: string; profileId?: string; destinationId?: string;
  name?: string; status?: string; active?: boolean; reason?: string; endOfficer?: boolean; confirmLast?: boolean;
  policyClass?: string; policyRoster?: string; policyVersion?: string;
};
type Group = { id: string; name: string | null; typeId: string | null; active: boolean };
type Assignment = { member: boolean; officer: boolean; status: string; companion: boolean };
const groupFields = 'id,group_name AS name,group_type_id AS "typeId",is_active IS TRUE AS active';
const typeFields = "id,group_type_name AS name,is_active AS active";
const typeActions = ["createType", "editType", "setTypeActive"];
const groupActions = ["createGroup", "editGroup", "setGroupActive"];
const memberActions = ["addMember", "moveMember", "setStatus"];

function fail(message: string): never { throw new GroupError(message); }
function id(value: string | undefined) {
  if (!value || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) fail("Identitas pilihan tidak valid.");
  return value.toLowerCase();
}
function name(value: string | undefined) {
  const clean = value?.trim().replace(/\s+/g, " ");
  if (!clean || clean.length > 160) fail("Isi nama antara 1 dan 160 karakter.");
  return clean;
}
function active(value: boolean | undefined) {
  if (typeof value !== "boolean") fail("Pilih status yang valid.");
  return value;
}

async function audit(db: Db, actor: Actor, c: Change, before: object | null, after: object) {
  await db.query(`INSERT INTO group_history(actor_id,group_id,type_id,profile_id,action,reason,before_state,after_state)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [actor.id, c.groupId || null, c.typeId || null, c.profileId || null, c.action, c.reason?.trim() || null, before, after]);
}

async function changeCatalog(db: Db, actor: Actor, c: Change) {
  // Serialize catalog name checks without placing a new uniqueness restriction on legacy records.
  await db.query("SELECT pg_advisory_xact_lock(721148)");
  if (c.action === "setAttendancePolicy") return changeAttendancePolicy(db, actor, c);
  if (typeActions.includes(c.action)) {
    const oldId = c.action === "createType" ? null : id(c.typeId);
    const before = oldId && (await db.query(`SELECT ${typeFields} FROM group_type WHERE id=$1 FOR UPDATE`, [oldId])).rows[0];
    if (oldId && !before) fail("Tipe grup tidak ditemukan.");
    let result;
    if (c.action === "setTypeActive") {
      result = await db.query(`UPDATE group_type SET is_active=$2 WHERE id=$1 RETURNING ${typeFields}`, [oldId, active(c.active)]);
    } else {
      const label = name(c.name);
      if ((await db.query(`SELECT 1 FROM group_type WHERE lower(regexp_replace(trim(group_type_name),'[[:space:]]+',' ','g'))=lower($1)
        AND id IS DISTINCT FROM $2::uuid`, [label, oldId])).rowCount) fail("Nama tipe sudah digunakan.");
      result = oldId
        ? await db.query(`UPDATE group_type SET group_type_name=$2 WHERE id=$1 RETURNING ${typeFields}`, [oldId, label])
        : await db.query(`INSERT INTO group_type(group_type_name) VALUES($1) RETURNING ${typeFields}`, [label]);
    }
    const row = result.rows[0];
    await audit(db, actor, { action: c.action, reason: c.reason, typeId: row.id }, before || null, row);
    return;
  }
  const oldId = c.action === "createGroup" ? null : id(c.groupId);
  const before = oldId && (await db.query<Group>(`SELECT ${groupFields} FROM "group" WHERE id=$1 FOR UPDATE`, [oldId])).rows[0];
  if (oldId && !before) fail("Grup tidak ditemukan.");
  let result;
  if (c.action === "setGroupActive") {
    result = await db.query(`UPDATE "group" SET is_active=$2 WHERE id=$1 RETURNING ${groupFields}`, [oldId, active(c.active)]);
  } else {
    const typeId = id(c.typeId), label = name(c.name);
    const type = (await db.query("SELECT is_active FROM group_type WHERE id=$1 FOR SHARE", [typeId])).rows[0];
    if (!type || (!type.is_active && (!before || before.typeId !== typeId))) fail("Pilih tipe grup yang aktif.");
    if ((await db.query(`SELECT 1 FROM "group" WHERE group_type_id=$1 AND lower(regexp_replace(trim(group_name),'[[:space:]]+',' ','g'))=lower($2)
      AND id IS DISTINCT FROM $3::uuid`, [typeId, label, oldId])).rowCount) fail("Nama grup sudah digunakan pada tipe ini.");
    result = oldId
      ? await db.query(`UPDATE "group" SET group_name=$2,group_type_id=$3 WHERE id=$1 RETURNING ${groupFields}`, [oldId, label, typeId])
      : await db.query(`INSERT INTO "group"(group_name,group_type_id,is_active) VALUES($1,$2,true) RETURNING ${groupFields}`, [label, typeId]);
  }
  const row = result.rows[0];
  if (before && c.action === "editGroup" && before.typeId !== row.typeId)
    await cleanupAutoCompanions(db, row.id);
  await audit(db, actor, { action: c.action, reason: c.reason, groupId: row.id, typeId: row.typeId }, before || null, row);
}

async function changeAttendancePolicy(db: Db, actor: Actor, c: Change) {
  const typeId = id(c.typeId);
  const { policyClass, policyRoster, policyVersion } = c;
  if (!policyClass || !["regular", "children", "family"].includes(policyClass) ||
      !policyRoster || !["members", "combined", "separate"].includes(policyRoster))
    fail("Pilih konteks kelas dan peserta absensi yang tersedia.");
  if (!policyVersion || !/^(0|[1-9]\d{0,9})$/.test(policyVersion))
    fail("Versi aturan absensi tidak valid.");
  const childClass = policyClass !== "regular", trackCompanions = policyClass === "family";
  const includeOfficers = policyRoster !== "members", splitOfficers = policyRoster === "separate";

  // Session creation and activation lock their group before reading its effective policy.
  const groups = await db.query<{id: string}>(`SELECT id FROM "group" WHERE group_type_id=$1 ORDER BY id FOR UPDATE`, [typeId]);
  if (!(await db.query("SELECT id FROM group_type WHERE id=$1 FOR UPDATE", [typeId])).rowCount)
    fail("Tipe grup tidak ditemukan.");
  // An activation may update the same account after locking its groups. Follow that lock order.
  await db.query("SELECT id FROM auth_account WHERE id=$1 FOR SHARE", [actor.id]);
  const access = await db.query(`SELECT a.id FROM auth_account a WHERE a.id=$1 AND a.active
    AND NOT a.must_change_password AND (a.roles ? 'admin' OR EXISTS (
      SELECT 1 FROM profile_role pr WHERE pr.profile_id=a.profile_id AND pr.role_code='superadmin'))`, [actor.id]);
  if (!access.rowCount) fail("Hanya Super Admin dapat mengubah aturan absensi.");
  const before = (await db.query<AttendancePolicy>(
    `SELECT ${policyFields} FROM group_type_attendance_settings WHERE type_id=$1`, [typeId])).rows[0];
  if (before.version !== Number(policyVersion)) fail("Aturan telah berubah. Muat ulang sebelum menyimpan.");
  if (before.childClass === childClass && before.trackCompanions === trackCompanions &&
      before.includeOfficers === includeOfficers && before.splitOfficers === splitOfficers) return;
  const after: AttendancePolicy = { childClass, trackCompanions, includeOfficers, splitOfficers, version: before.version + 1 };
  await db.query(`INSERT INTO group_type_attendance_policy(type_id,child_class,track_companions,include_officers,split_officers,version)
    VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(type_id) DO UPDATE SET child_class=excluded.child_class,
      track_companions=excluded.track_companions,include_officers=excluded.include_officers,
      split_officers=excluded.split_officers,version=excluded.version`,
    [typeId, childClass, trackCompanions, includeOfficers, splitOfficers, after.version]);
  if (before.trackCompanions && !trackCompanions)
    for (const group of groups.rows) await cleanupAutoCompanions(db, group.id);
  await audit(db, actor, {action: c.action, typeId, reason: c.reason}, before, after);
}

async function loadAssignment(db: Db, groupId: string, profileId: string) {
  return (await db.query<Assignment>(`SELECT is_anggota IS TRUE AS member,is_pengurus IS TRUE AS officer,
    is_pendamping IS TRUE AS companion,status FROM profile_group WHERE group_id=$1 AND profile_id=$2 FOR UPDATE`,
    [groupId, profileId])).rows[0] ?? null;
}

async function saveAssignment(db: Db, actor: Actor, c: Change, before: Assignment | null, after: Assignment, otherGroupId?: string) {
  await db.query(`INSERT INTO profile_group(profile_id,group_id,is_anggota,is_pengurus,status)
    VALUES ($1,$2,$3,$4,$5) ON CONFLICT(profile_id,group_id) DO UPDATE SET
    is_anggota=excluded.is_anggota,is_pengurus=excluded.is_pengurus,status=excluded.status`,
    [c.profileId, c.groupId, after.member, after.officer, after.status]);
  await audit(db, actor, c, before, otherGroupId ? { ...after, otherGroupId } : after);
}

async function checkRemoval(db: Db, c: Change, groupId: string, profileId: string) {
  if (c.confirmLast === true) return;
  const others = await db.query(`SELECT 1 FROM profile_group WHERE group_id=$1 AND profile_id<>$2
    AND status='Aktif' AND is_pengurus LIMIT 1`, [groupId, profileId]);
  if (!others.rowCount) fail("Konfirmasikan pelepasan pengurus aktif terakhir pada grup ini.");
}
const emptyAssignment: Assignment = { member: false, officer: false, companion: false, status: "Nonaktif" };
function asMember(previous: Assignment | null): Assignment {
  if (previous?.officer && previous.status !== "Aktif") fail("Tinjau dan lepaskan penugasan pengurus lama sebelum mengaktifkan anggota.");
  return { ...(previous ?? emptyAssignment), member: true, status: "Aktif" };
}

async function changeAssignment(db: Db, actor: Actor, input: Change) {
  const groupId = id(input.groupId), profileId = id(input.profileId);
  const destination = input.action === "moveMember" ? id(input.destinationId) : null;
  if (destination === groupId) fail("Pilih grup tujuan yang berbeda.");
  const groups = (await db.query<Group>(`SELECT ${groupFields} FROM "group" WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE`,
    [destination ? [groupId, destination] : [groupId]])).rows;
  const source = groups.find(g => g.id === groupId);
  if (!source) fail("Grup asal tidak ditemukan.");
  if (destination && !groups.find(g => g.id === destination)?.active) fail("Grup tujuan harus aktif.");
  if (!(await db.query("SELECT id FROM profile WHERE id=$1 FOR KEY SHARE", [profileId])).rowCount) fail("Profil tidak ditemukan.");
  const c: Change = { action: input.action, groupId, profileId, reason: input.reason };
  const before = await loadAssignment(db, groupId, profileId);
  const superAdmin = actor.roles.includes("admin");
  let after: Assignment;
  switch (c.action) {
    case "addMember":
      if (!source.active) fail("Grup sudah diarsipkan.");
      after = asMember(before);
      break;
    case "moveMember": {
      if (!destination || !before?.member || before.status !== "Aktif") fail("Pilih anggota aktif yang akan dipindahkan.");
      if (input.endOfficer && !superAdmin) fail("Hanya Super Admin dapat mengakhiri tugas pengurus.");
      const keepOfficer = before.officer && !input.endOfficer;
      if (before.officer && !keepOfficer) await checkRemoval(db, input, groupId, profileId);
      after = { ...before, member: false, officer: keepOfficer, status: keepOfficer || before.companion ? "Aktif" : "Nonaktif" };
      const previousDestination = await loadAssignment(db, destination, profileId);
      await saveAssignment(db, actor, { ...c, groupId: destination }, previousDestination, asMember(previousDestination), groupId);
      break;
    }
    case "setStatus": {
      const status = input.status;
      if (!status || !["Aktif", "Cuti", "Lulus", "Nonaktif"].includes(status)) fail("Status anggota tidak valid.");
      if (!before?.member) fail("Keanggotaan tidak ditemukan.");
      if (!source.active && status === "Aktif") fail("Aktifkan grup sebelum mengaktifkan keanggotaan.");
      after = { ...before, status };
      if (before.officer && before.status !== status && (status === "Aktif" || before.status === "Aktif")) {
        if (!superAdmin || !input.endOfficer) fail("Pelepasan tugas pengurus harus dipilih oleh Super Admin.");
        if (before.status === "Aktif") await checkRemoval(db, input, groupId, profileId);
        after.officer = false;
      }
      break;
    }
    case "setOfficer": {
      const assign = active(input.active);
      if (!assign && !before?.officer) fail("Penugasan pengurus tidak ditemukan.");
      if (assign && !source.active) fail("Aktifkan grup sebelum menunjuk pengurus.");
      if (assign && before?.member && before.status !== "Aktif") fail("Aktifkan keanggotaan sebelum menunjuk pengurus.");
      if (!assign && before?.officer && before.status === "Aktif") await checkRemoval(db, input, groupId, profileId);
      after = { ...(before ?? emptyAssignment), officer: assign, status: assign ? "Aktif" : before!.status };
      if (!assign && !after.member && !after.companion) after.status = "Nonaktif";
      break;
    }
    default:
      fail("Tindakan tidak dikenal.");
  }
  if (!destination && before && before.member === after.member && before.officer === after.officer && before.status === after.status) return;
  await saveAssignment(db, actor, c, before, after, destination ?? undefined);
  if (before?.member && before.status === "Aktif" && (!after.member || after.status !== "Aktif"))
    await cleanupAutoCompanions(db, groupId);
}

/** Actor must be supplied by the authenticated server entry point, never by form data. */
export async function mutateGroup(actor: Actor, input: Change): Promise<void> {
  if (!actor.roles.includes("admin") && !(actor.roles.includes("karyawan") && memberActions.includes(input.action)))
    fail("Anda tidak memiliki wewenang untuk tindakan ini.");
  id(actor.id);
  if ((input.reason?.length ?? 0) > 500) fail("Alasan maksimal 500 karakter.");
  const catalog = input.action === "setAttendancePolicy" || typeActions.includes(input.action) || groupActions.includes(input.action);
  if (!catalog && input.action !== "setOfficer" && !memberActions.includes(input.action)) fail("Tindakan tidak dikenal.");
  try {
    await transaction(db => catalog ? changeCatalog(db, actor, input) : changeAssignment(db, actor, input));
  } catch (error) {
    if (isKtbMembershipConflict(error)) fail("Satu profil hanya dapat menjadi anggota atau pengurus aktif di satu KTB Kelompok. Periksa penugasan lama dan gunakan Pindahkan anggota untuk berpindah grup. Lepaskan tugas pengurus lama bila diperlukan.");
    throw error;
  }
}
