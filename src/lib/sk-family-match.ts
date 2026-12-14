import { sql } from "drizzle-orm";
import { db } from "../db";
import type { DUData } from "./daftar-ulang";

type Reader = Pick<typeof db, "execute">;
type Match = { id: string; name: string; address: string | null; father: boolean; mother: boolean; contact: boolean };
const cleanName = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
const phone = (value: string) => value.replace(/\D/g, "").replace(/^0/, "62");

export async function matchFamily(reader: Reader, data: DUData) {
  const [dad, mom] = [data.suami, data.istri].map(p => ({
    name: cleanName(p.fullName || ""), email: (p.email || "").trim().toLowerCase(), hp: phone(p.hp || ""),
  }));
  const rows = await reader.execute<Match>(sql`
    WITH parents AS (
      SELECT pf.family_id, lower(trim(pf.family_role_name)) AS role,
        lower(regexp_replace(trim(p.full_name), '\\s+', ' ', 'g')) AS name,
        lower(trim(coalesce(p.profile_email, ''))) AS email,
        regexp_replace(regexp_replace(coalesce(p.profile_hp,''), '[^0-9]', '', 'g'), '^0', '62') AS hp
      FROM profile_family pf JOIN profile p ON p.id=pf.profile_id
    ), candidates AS (
      SELECT family_id, role, name,
        CASE WHEN role='ayah' THEN name=${dad.name} AND ${dad.name} <> ''
             ELSE name=${mom.name} AND ${mom.name} <> '' END AS same_name,
        CASE WHEN role='ayah' THEN (email<>'' AND email=${dad.email}) OR (length(hp)>=9 AND hp=${dad.hp})
             ELSE (email<>'' AND email=${mom.email}) OR (length(hp)>=9 AND hp=${mom.hp}) END AS same_contact
      FROM parents WHERE role IN ('ayah','ibu')
    )
    SELECT f.id, coalesce(f.family_name,'') AS name, f.family_address AS address,
      bool_or(role='ayah' AND same_name) AS father, bool_or(role='ibu' AND same_name) AS mother,
      bool_or(same_name AND same_contact) AS contact
    FROM candidates c JOIN family f ON f.id=c.family_id WHERE same_name OR same_contact
    GROUP BY f.id ORDER BY f.family_name, f.id`);
  const only = rows.length === 1 ? rows[0] : undefined;
  const automatic = only?.father && only.mother && only.contact ? only.id : null;
  return { automatic, candidates: Array.from(rows), review: !automatic };
}
