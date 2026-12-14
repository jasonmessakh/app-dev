/**
 * Tahap 1c – backfill (aman diulang, hanya menambah data):
 * 1) auth_account tanpa profile -> dibuatkan profile, lalu dihubungkan
 * 2) auth_account.roles -> profile_role
 * 3) interview_schedule.interviewer_profile_id diisi dari auth_account.profile_id
 */
import { sql } from "drizzle-orm";
import { db } from "./index";
import { portalToProfile } from "../lib/portal-roles";


async function main() {
  const baru = await db.execute(sql`
    WITH a AS (SELECT id, name, email, phone FROM auth_account WHERE profile_id IS NULL),
    ins AS (
      INSERT INTO profile (full_name, profile_email, profile_hp)
      SELECT name, lower(email), phone FROM a RETURNING id, profile_email
    )
    UPDATE auth_account x SET profile_id = ins.id FROM ins
    WHERE x.profile_id IS NULL AND lower(x.email) = ins.profile_email`);
  console.log(`Profile baru untuk akun tanpa profile: +${baru.count ?? 0}`);

  for (const [lama, code] of Object.entries(portalToProfile)) {
    await db.execute(sql`
      INSERT INTO profile_role (profile_id, role_code)
      SELECT profile_id, ${code} FROM auth_account
      WHERE profile_id IS NOT NULL AND roles @> ${JSON.stringify([lama])}::jsonb
      ON CONFLICT DO NOTHING`);
  }

  const iv = await db.execute(sql`
    UPDATE interview_schedule s SET interviewer_profile_id = a.profile_id
    FROM auth_account a
    WHERE a.id = s.interviewer_id AND s.interviewer_profile_id IS NULL AND a.profile_id IS NOT NULL`);
  console.log(`Jadwal wawancara terhubung ke profile pewawancara: +${iv.count ?? 0}`);

  const [c] = await db.execute(sql`SELECT
    (SELECT count(*)::int FROM auth_account WHERE profile_id IS NULL) AS akun_tanpa_profile,
    (SELECT count(*)::int FROM interview_schedule WHERE interviewer_profile_id IS NULL) AS jadwal_tanpa_profile`);
  console.log("Sisa (harus 0):", c);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
