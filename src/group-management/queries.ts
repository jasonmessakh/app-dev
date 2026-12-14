import { pool } from "../hr/db";

export type GroupSummary = {
  id: string; name: string; typeId: string | null; typeName: string; active: boolean;
  memberCount: number; officerCount: number;
};
export type GroupTypeSummary = { id: string; name: string; active: boolean; groupCount: number };
export type AttendancePolicy = {
  childClass: boolean; trackCompanions: boolean; includeOfficers: boolean; splitOfficers: boolean; version: number;
};
export const policyFields = `child_class AS "childClass", track_companions AS "trackCompanions",
  include_officers AS "includeOfficers", split_officers AS "splitOfficers", version`;
export type ProfileSummary = { profileId: string; name: string; family: string };
type Assignment = { status: string; member: boolean; officer: boolean };
export type GroupPerson = ProfileSummary & Assignment;
export type ProfileMembership = Assignment & { groupId: string; groupName: string; active: boolean };
export type GroupHistoryEntry = {
  id: string; createdAt: Date; actorName: string; profileName: string; action: string;
  actionLabel: string; reason: string; otherGroupName: string;
  before: Record<string, unknown>; after: Record<string, unknown>;
};

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const groupName = "coalesce(nullif(trim(g.group_name), ''), 'Grup tanpa nama')";
const profileName = "coalesce(nullif(trim(p.full_name), ''), nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'Profil tanpa nama')";
const typeName = "coalesce(nullif(trim(t.group_type_name), ''), 'Tanpa nama tipe')";
const counts = `count(pg.id) FILTER (WHERE pg.status='Aktif' AND pg.is_anggota)::int AS "memberCount",
  count(pg.id) FILTER (WHERE pg.status='Aktif' AND pg.is_pengurus)::int AS "officerCount"`;
const groups = `SELECT g.id, ${groupName} AS name, g.group_type_id AS "typeId",
    CASE WHEN t.id IS NULL THEN 'Tanpa tipe' ELSE ${typeName} END AS "typeName",
    g.is_active IS TRUE AS active, ${counts}
  FROM "group" g LEFT JOIN group_type t ON t.id=g.group_type_id
  LEFT JOIN profile_group pg ON pg.group_id=g.id`;
const profileFields = `p.id AS "profileId", ${profileName} AS name,
  coalesce((SELECT string_agg(DISTINCT f.family_name, ', ' ORDER BY f.family_name)
    FROM profile_family pf JOIN family f ON f.id=pf.family_id
    WHERE pf.profile_id=p.id AND trim(f.family_name)<>''), '') AS family`;
const assignmentFields = "pg.status, pg.is_anggota IS TRUE AS member, pg.is_pengurus IS TRUE AS officer";

export async function listGroups(filters: { q?: string; typeId?: string; status?: string; withoutOfficer?: boolean } = {}) {
  if (filters.typeId && !uuid.test(filters.typeId)) return [];
  const active = filters.status === "active" ? true : filters.status === "archived" ? false : null;
  return (await pool.query<GroupSummary>(`${groups}
    WHERE strpos(lower(${groupName}),lower($1))>0 AND ($2::uuid IS NULL OR t.id=$2)
      AND ($3::boolean IS NULL OR coalesce(g.is_active,false)=$3)
    GROUP BY g.id,t.id
    HAVING NOT $4::boolean OR (g.is_active AND count(pg.id) FILTER (WHERE pg.status='Aktif' AND pg.is_pengurus)=0)
    ORDER BY "typeName",name,g.id`, [filters.q?.trim() || "", filters.typeId || null, active, !!filters.withoutOfficer])).rows;
}

export async function getGroup(id: string) {
  if (!uuid.test(id)) return null;
  return (await pool.query<GroupSummary>(`${groups} WHERE g.id=$1 GROUP BY g.id,t.id`, [id])).rows[0] ?? null;
}

export async function listTypes() {
  return (await pool.query<GroupTypeSummary>(`SELECT t.id, ${typeName} AS name,
      t.is_active AS active, count(g.id)::int AS "groupCount"
    FROM group_type t LEFT JOIN "group" g ON g.group_type_id=t.id
    GROUP BY t.id ORDER BY name,t.id`)).rows;
}

export async function listTypesWithPolicy() {
  return (await pool.query<GroupTypeSummary & AttendancePolicy>(`SELECT t.id, ${typeName} AS name,
      t.is_active AS active, (SELECT count(*)::int FROM "group" g WHERE g.group_type_id=t.id) AS "groupCount",
      ${policyFields}
    FROM group_type t JOIN group_type_attendance_settings settings ON settings.type_id=t.id
    ORDER BY name,t.id`)).rows;
}

export async function listPeople(groupId: string) {
  if (!uuid.test(groupId)) return [];
  return (await pool.query<GroupPerson>(`SELECT ${profileFields}, ${assignmentFields}
    FROM profile_group pg JOIN profile p ON p.id=pg.profile_id
    WHERE pg.group_id=$1 ORDER BY name,family,p.id`, [groupId])).rows;
}

export async function getProfileMemberships(profileId: string) {
  if (!uuid.test(profileId)) return [];
  return (await pool.query<ProfileMembership>(`SELECT g.id AS "groupId", ${groupName} AS "groupName",
      g.is_active IS TRUE AS active, ${assignmentFields}
    FROM profile_group pg JOIN "group" g ON g.id=pg.group_id
    WHERE pg.profile_id=$1 ORDER BY "groupName",g.id`, [profileId])).rows;
}

export async function searchProfiles(q: string, sort?: {key: string; dir: "asc" | "desc"}) {
  if (!q.trim()) return [];
  const direction = sort?.dir === "desc" ? "DESC" : "ASC";
  const order = sort?.key === "family"
    ? `NULLIF(family, '') ${direction} NULLS LAST, name`
    : sort?.key === "name" ? `name ${direction}, family` : "name, family";
  return (await pool.query<ProfileSummary>(`SELECT * FROM (
      SELECT ${profileFields} FROM profile p WHERE strpos(lower(${profileName}),lower($1))>0
    ) AS matches ORDER BY ${order}, "profileId" LIMIT 50`, [q.trim()])).rows;
}

export async function getGroupProfile(id: string) {
  if (!uuid.test(id)) return null;
  return (await pool.query<ProfileSummary>(`SELECT ${profileFields} FROM profile p WHERE p.id=$1`, [id])).rows[0] ?? null;
}

const actionLabels: Record<string, string> = {
  createGroup: "Pembuatan grup", editGroup: "Perubahan grup", setGroupActive: "Perubahan status grup",
  createType: "Pembuatan tipe", editType: "Perubahan tipe", setTypeActive: "Perubahan status tipe",
  addMember: "Penambahan anggota", moveMember: "Perpindahan anggota",
  setStatus: "Perubahan status keanggotaan", setOfficer: "Perubahan penugasan pengurus",
};

export async function listHistory(groupId: string): Promise<GroupHistoryEntry[]> {
  if (!uuid.test(groupId)) return [];
  const { rows } = await pool.query<Omit<GroupHistoryEntry, "actionLabel">>(`
    SELECT h.id,h.created_at AS "createdAt",a.name AS "actorName", h.action, coalesce(h.reason,'') AS reason,
      CASE WHEN p.id IS NULL THEN '' ELSE ${profileName} END AS "profileName",
      coalesce(h.before_state,'{}'::jsonb) AS before, coalesce(h.after_state,'{}'::jsonb) AS after,
      coalesce(g.group_name,'') AS "otherGroupName"
    FROM group_history h JOIN auth_account a ON a.id=h.actor_id
    LEFT JOIN profile p ON p.id=h.profile_id
    LEFT JOIN "group" g ON g.id::text=h.after_state->>'otherGroupId'
    WHERE h.group_id=$1 ORDER BY h.created_at DESC,h.id`, [groupId]);
  return rows.map(row => ({ ...row, actionLabel: actionLabels[row.action] ?? row.action }));
}
