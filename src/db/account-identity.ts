import type { PoolClient } from "pg";
import { ensure } from "../hr/domain";

type Connection = Pick<PoolClient, "query">;

/** Reuse an existing member profile only when the email identifies exactly one person. */
export async function linkAccountProfile(c: Connection, accountId: string): Promise<string> {
  const { rows: [account] } = await c.query("SELECT id,email,name,phone,profile_id FROM auth_account WHERE id=$1 FOR UPDATE", [accountId]);
  ensure(account, "Akun tidak ditemukan.");
  const email = account.email.toLowerCase();
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [email]);
  let pid: string | undefined = account.profile_id;
  if (!pid) {
    const candidates = await c.query(`
      SELECT p.id FROM profile p LEFT JOIN "user" u ON u.id=p.user_id
      WHERE lower(p.profile_email)=$1 OR lower(u.email)=$1`, [email]);
    ensure(candidates.rows.length <= 1, "Email terkait beberapa profil. Cocokkan profil secara manual.");
    pid = candidates.rows[0]?.id;
    if (!pid) {
      const added = await c.query("INSERT INTO profile(full_name,profile_email,profile_hp) VALUES($1,$2,$3) RETURNING id", [account.name,email,account.phone]);
      pid = added.rows[0].id as string;
    }
    const other = await c.query("SELECT 1 FROM auth_account WHERE profile_id=$1 AND id<>$2", [pid, accountId]);
    ensure(!other.rowCount, "Profil sudah terhubung dengan akun lain.");
    await c.query("UPDATE auth_account SET profile_id=$2 WHERE id=$1", [accountId,pid]);
  }
  const { rows: [profile] } = await c.query("SELECT user_id FROM profile WHERE id=$1 FOR UPDATE", [pid]);
  if (profile.user_id) {
    const duplicate = await c.query("SELECT 1 FROM profile WHERE user_id=$1 AND id<>$2", [profile.user_id,pid]);
    ensure(!duplicate.rowCount, "Identitas pengguna terhubung dengan beberapa profil.");
  } else {
    const users = await c.query('SELECT id FROM "user" WHERE lower(email)=$1', [email]);
    ensure(users.rows.length <= 1, "Terdapat lebih dari satu identitas untuk email ini.");
    const uid = users.rows[0]?.id ?? (await c.query('INSERT INTO "user"(email) VALUES($1) RETURNING id', [email])).rows[0].id;
    const linked = await c.query("SELECT 1 FROM profile WHERE user_id=$1 AND id<>$2", [uid,pid]);
    ensure(!linked.rowCount, "Identitas pengguna telah terhubung ke profil lain.");
    await c.query("UPDATE profile SET user_id=$1 WHERE id=$2", [uid,pid]);
  }
  return pid;
}
