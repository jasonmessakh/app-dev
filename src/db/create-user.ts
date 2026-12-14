import { hashPassword } from "../lib/password";
import { transaction, pool } from "../hr/db";
import { savePortalRoles } from "./portal-account";
import type { Role } from "./schema-auth";

async function main() {
  const [email, password, name, roleList = "anggota"] = process.argv.slice(2);
  const roles = roleList.split(",").map(x => x.trim()) as Role[];
  if (!email || !name || !password || password.length < 12 || roles.some(r => !["admin","karyawan","interviewer","anggota"].includes(r))) {
    throw new Error("Isi email, kata sandi minimal 12 karakter, nama, dan peran yang valid.");
  }
  await transaction(async c => {
    const { rows: [account] } = await c.query(
      "INSERT INTO auth_account(email,name,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name RETURNING id",
      [email.trim().toLowerCase(),name,hashPassword(password)]);
    await savePortalRoles(c,account.id,roles,password);
  });
  console.log("Akun portal dan profil siap. Kata sandi harus diperbarui saat masuk.");
}
main().catch(e => {console.error(e.message);process.exitCode=1;}).finally(() => pool.end());
