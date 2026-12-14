import type { PoolClient } from "pg";
import type { Role } from "./schema-auth";
import { linkAccountProfile } from "./account-identity";
import { hashPassword } from "../lib/password";

import { portalToProfile as map } from "../lib/portal-roles";

export async function savePortalRoles(c: PoolClient, id: string, roles: Role[], password?: string, actorId?: string) {
  await c.query("SELECT pg_advisory_xact_lock(721145)");
  if (!roles.includes("admin")) {
    if (actorId === id) throw new Error("Admin tidak dapat mencabut akses admin sendiri.");
    const last = await c.query(`SELECT 1 FROM hr_account_directory d WHERE d.account_id=$1 AND d.active AND 'SUPERADMIN'=ANY(d.roles)
      AND NOT EXISTS(SELECT 1 FROM hr_account_directory x WHERE x.active AND x.id<>d.id AND 'SUPERADMIN'=ANY(x.roles))`, [id]);
    if (last.rowCount) throw new Error("Minimal satu superadmin aktif harus tetap ada.");
  }
  const pid = await linkAccountProfile(c,id);
  const codes = roles.map(r => map[r]);
  await c.query("UPDATE auth_account SET roles=$2 WHERE id=$1", [id,JSON.stringify(roles)]);
  await c.query("DELETE FROM profile_role WHERE profile_id=$1 AND role_code=ANY($2::text[]) AND NOT role_code=ANY($3::text[])",
    [pid,Object.values(map),codes]);
  await c.query("INSERT INTO profile_role(profile_id,role_code) SELECT $1,r FROM unnest($2::text[]) r ON CONFLICT DO NOTHING", [pid,codes]);
  if (password) {
    await c.query("UPDATE auth_account SET password_hash=$2,must_change_password=true WHERE id=$1", [id,hashPassword(password)]);
    await c.query("DELETE FROM auth_session WHERE account_id=$1", [id]);
  }
}
