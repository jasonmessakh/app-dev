import { pool } from "../hr/db";
import { PERIODE_RE } from "../lib/periode";
import type { Meeting } from "./report";

export async function reportOptions() {
  const result = await pool.query<{id: string; name: string; semester: string}>(`
    select distinct g.id, coalesce(nullif(g.group_name, ''), 'Grup tanpa nama') as name,
           extract(year from s.tanggal_wib)::int::text ||
           case when extract(month from s.tanggal_wib) <= 6 then '-S1' else '-S2' end as semester
      from absensi_sesi s join "group" g on g.id = s.group_id
     where s.cancelled_at is null
     order by name, g.id, semester desc`);
  return result.rows;
}

export async function countedMeetings(groupId: string, semester: string): Promise<Meeting[]> {
  if (!PERIODE_RE.test(semester)) throw new Error("Semester tidak valid.");
  const start = semester.slice(0, 4) + (semester.endsWith("S1") ? "-01-01" : "-07-01");
  // Independent projections keep a parent's single attendance fact separate from links to siblings.
  const result = await pool.query<Meeting>(`
    SELECT s.id, to_char(s.tanggal_wib, 'YYYY-MM-DD') AS date, s.sesi_ke_hari_ini AS sequence,
           s.nama AS title, s.policy_snapshot AS policy,
           array_to_json(ARRAY(SELECT json_build_object(
                   'profileId', a.profile_id, 'name', a.nama_peserta, 'kind', a.participant_kind,
                   'familyId', a.family_id, 'present', a.is_masuk, 'note', a.catatan, 'reason', a.alasan_label)
                 FROM absensi a WHERE a.sesi_id=s.id ORDER BY a.nama_peserta, a.profile_id)) AS entries,
           array_to_json(ARRAY(SELECT json_build_object('childProfileId', l.child_profile_id, 'companionProfileId', l.companion_profile_id,
                   'role', l.family_role)
                 FROM absensi_family_link l WHERE l.sesi_id=s.id ORDER BY l.child_profile_id, l.family_role, l.companion_profile_id)) AS "familyLinks",
           array_to_json(ARRAY(SELECT json_build_object('childProfileId', v.child_profile_id, 'name', v.nama)
                 FROM absensi_guest v WHERE v.sesi_id=s.id ORDER BY v.child_profile_id)) AS guests
      FROM absensi_sesi s
     WHERE s.group_id=$1 AND s.cancelled_at IS NULL AND s.dihitung AND s.tanggal_wib >= $2::date
       AND s.tanggal_wib < $2::date + interval '6 months'
     ORDER BY s.tanggal_wib, s.sesi_ke_hari_ini, s.id`, [groupId, start]);
  return result.rows;
}
