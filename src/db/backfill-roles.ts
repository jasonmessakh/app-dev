/**
 * Tahap 1 – backfill (aman diulang, hanya menambah data):
 * 1) Kolom isRoleX di profile  -> profile_role
 * 2) auth_account -> profile (lewat email) + peran jsonb -> profile_role
 * Tidak mengubah/menghapus kolom lama.
 */
import { sql } from "drizzle-orm";
import { db } from "./index";
import { portalToProfile } from "../lib/portal-roles";

const KOLOM: [string, string][] = [
  ["is_member", "anggota"], ["is_role_child", "anak"], ["is_role_interviewer", "pewawancara"],
  ["is_role_karyawan", "karyawan"], ["is_role_atasan1", "atasan_1"], ["is_role_atasan2", "atasan_2"],
  ["is_role_hrd", "hrd"], ["is_role_finance", "finance"], ["is_role_konselor", "konselor"],
  ["is_role_konselor_admin", "konselor_admin"], ["is_role_admin", "admin_bpe"], ["is_role_super_admin", "superadmin"],
];

async function main() {
  // 1) isRoleX -> profile_role
  for (const [kolom, code] of KOLOM) {
    const r = await db.execute(sql`
      INSERT INTO profile_role (profile_id, role_code)
      SELECT id, ${code} FROM profile WHERE ${sql.identifier(kolom)} IS TRUE
      ON CONFLICT DO NOTHING`);
    console.log(`${kolom.padEnd(24)} -> ${code.padEnd(15)} +${r.count ?? 0}`);
  }

  // 2a) Hubungkan auth_account ke profile lewat email (user.email lalu profile_email)
  const link = await db.execute(sql`
    UPDATE auth_account a SET profile_id = p.id
    FROM profile p LEFT JOIN "user" u ON u.id = p.user_id
    WHERE a.profile_id IS NULL
      AND (lower(u.email) = lower(a.email) OR lower(p.profile_email) = lower(a.email))`);
  console.log(`auth_account terhubung ke profile: +${link.count ?? 0}`);

  // 2b) Peran auth_account -> profile_role
  for (const [lama, code] of Object.entries(portalToProfile)) {
    await db.execute(sql`
      INSERT INTO profile_role (profile_id, role_code)
      SELECT profile_id, ${code} FROM auth_account
      WHERE profile_id IS NOT NULL AND roles @> ${JSON.stringify([lama])}::jsonb
      ON CONFLICT DO NOTHING`);
  }

  const sisa = await db.execute(sql`SELECT email, name, roles FROM auth_account WHERE profile_id IS NULL ORDER BY email`);
  if (sisa.length) {
    console.log(`\n${sisa.length} akun belum punya profile (cek manual / buatkan profile):`);
    for (const a of sisa) console.log(` - ${a.email} (${a.name}) ${JSON.stringify(a.roles)}`);
  }
  const ring = await db.execute(sql`SELECT role_code, count(*)::int AS n FROM profile_role GROUP BY 1 ORDER BY 1`);
  console.log("\nRingkasan profile_role:"); for (const x of ring) console.log(` ${x.role_code}: ${x.n}`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
