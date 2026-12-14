// Canonical identities used by activation, reconciliation and session snapshots.
// family_role_name belongs to the profile–family relation; names and login accounts are not keys.
export const familyRosterCtes = `
  family_links AS (
    SELECT pf.profile_id, pf.family_id, lower(trim(pf.family_role_name)) AS family_role,
           count(*) OVER (PARTITION BY pf.profile_id) AS link_count
    FROM profile_family pf
  ),
  parent_roles AS (
    SELECT l.profile_id, l.family_id, l.family_role, l.link_count,
           count(*) OVER (PARTITION BY l.family_id,l.family_role) AS role_count,
           p.id IS NOT NULL AND p.is_role_child IS NOT TRUE AND NOT EXISTS (
             SELECT 1 FROM profile_role pr WHERE pr.profile_id=p.id AND pr.role_code='anak'
           ) AS adult
    FROM family_links l LEFT JOIN profile p ON p.id=l.profile_id
    WHERE l.family_role IN ('ayah','ibu')
  ),
  verified_families AS (
    SELECT family_id FROM parent_roles WHERE family_id IS NOT NULL GROUP BY family_id
    HAVING bool_and(link_count=1 AND role_count=1 AND adult)
  ),
  family_parents AS (
    SELECT p.profile_id AS parent_id,p.family_id,p.family_role AS parent_role
    FROM parent_roles p JOIN verified_families f USING (family_id)
  ),
  family_children AS (
    SELECT l.profile_id AS child_id,l.family_id FROM family_links l
    JOIN verified_families f USING (family_id)
    WHERE l.family_role='anak' AND l.link_count=1 AND l.profile_id IS NOT NULL
  )`;
