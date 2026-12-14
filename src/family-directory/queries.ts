import { pool } from "../hr/db";
import { profileSections, type DirectoryProfile } from "./profile-fields";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const pageSize = 20;
const familyName = "coalesce(nullif(trim(f.family_name), ''), 'Keluarga tanpa nama')";
const profileName = "coalesce(nullif(trim(p.full_name), ''), nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'Profil tanpa nama')";
const familyRole = "nullif(trim(pf.family_role_name), '')";

type FamilySummary = { id: string; name: string; memberCount: number };
type Member = { profileId: string; name: string; familyRole: string | null; birthday: string | null };
type Membership = { id: string; name: string; active: boolean; status: string };

// Query fragments come only from the allowlists below, including for direct server callers.
function sortBy(key: string, dir: string, columns: Record<string, string>, defaultKey: string) {
  const valid = Object.hasOwn(columns, key);
  const expression = columns[valid ? key : defaultKey];
  return expression + (valid && dir === "desc" ? " DESC" : " ASC") + " NULLS LAST";
}

const profileProjection = profileSections.flatMap(section => section.fields.map(([key]) => `'${key}', p."${key}"`)).join(", ");

export async function listFamilies(q = "", page = 1, sort = "", dir = "asc") {
  const requested = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const order = sortBy(sort, dir, {name: "lower(m.name)", memberCount: "m.member_count"}, "name");
  // A single snapshot keeps the count, bounds and rows consistent during SK activation.
  const { rows: [result] } = await pool.query<{
    families: FamilySummary[]; page: number; pageCount: number; total: number;
  }>(`
    WITH matches AS (
      SELECT f.id, ${familyName} AS name,
        (SELECT count(profile_id)::int FROM profile_family WHERE family_id=f.id) AS member_count
      FROM family f
      WHERE strpos(lower(${familyName}), lower($1)) > 0
    ), totals AS (
      SELECT count(*)::int AS total,
        greatest(1, ceil(count(*)::numeric / $2::integer)::int) AS pages FROM matches
    ), bounds AS (
      SELECT total, pages, least(pages, $3::bigint)::int AS page FROM totals
    )
    SELECT b.total, b.pages AS "pageCount", b.page,
      array_to_json(ARRAY(
        SELECT json_build_object('id', m.id, 'name', m.name, 'memberCount', m.member_count)
        FROM matches m ORDER BY ${order}, m.id
        LIMIT $2 OFFSET (b.page::bigint - 1) * $2
      )) AS families
    FROM bounds b`, [q.trim(), pageSize, requested]);
  return result;
}

export async function getFamily(id: string, sort = "", dir = "asc") {
  if (!uuid.test(id)) return null;
  const order = sortBy(sort, dir, {
    name: `lower(${profileName})`, familyRole: `lower(${familyRole})`, birthday: "p.birthday",
  }, "name");
  const { rows: [family] } = await pool.query<{
    id: string; name: string; address: string | null; marriageDate: string | null; members: Member[];
  }>(`
    SELECT f.id, ${familyName} AS name, nullif(trim(f.family_address), '') AS address, f.marriage_date AS "marriageDate",
      array_to_json(ARRAY(
        SELECT json_build_object('profileId', p.id, 'name', ${profileName}, 'familyRole', ${familyRole}, 'birthday', p.birthday)
        FROM profile_family pf JOIN profile p ON p.id=pf.profile_id
        WHERE pf.family_id=f.id ORDER BY ${order}, p.id
      )) AS members
    FROM family f WHERE f.id=$1`, [id]);
  return family ?? null;
}

export async function getFamilyMember(familyId: string, profileId: string, sort = "", dir = "asc") {
  if (!uuid.test(familyId) || !uuid.test(profileId)) return null;
  const groupName = "coalesce(nullif(trim(g.group_name), ''), 'Grup tanpa nama')";
  const order = sortBy(sort, dir, {
    name: `lower(${groupName})`, active: "CASE WHEN g.is_active IS TRUE THEN 'Aktif' ELSE 'Diarsipkan' END",
    status: "lower(pg.status)",
  }, "name");
  const { rows: [member] } = await pool.query<{
    name: string; familyName: string; familyRole: string | null; profile: DirectoryProfile; groups: Membership[];
  }>(`
    SELECT ${profileName} AS name, ${familyName} AS "familyName", ${familyRole} AS "familyRole",
      json_build_object(${profileProjection}) AS profile,
      array_to_json(ARRAY(
        SELECT json_build_object('id', g.id,
          'name', ${groupName},
          'active', g.is_active IS TRUE, 'status', pg.status)
        FROM profile_group pg JOIN "group" g ON g.id=pg.group_id
        WHERE pg.profile_id=p.id AND pg.is_anggota IS TRUE
        ORDER BY ${order}, g.id
      )) AS groups
    FROM profile_family pf JOIN family f ON f.id=pf.family_id JOIN profile p ON p.id=pf.profile_id
    WHERE pf.family_id=$1 AND pf.profile_id=$2`, [familyId, profileId]);
  return member ?? null;
}
