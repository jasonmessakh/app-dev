"use server";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "../../../db";
import { authAccount } from "../../../db/schema-auth";
import { createSession, currentPortalEntrance, destroySession, getCurrentUser, setCurrentPortalEntrance, rolesFromProfile, verifyPassword } from "../../../lib/auth";
import { canUseAdminPortal, effectivePortalRoles, isPortalEntrance, portalDestination, sessionHome } from "@/lib/portal-roles";

export async function login(fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const value = fd.get("entrance");
  const entrance = isPortalEntrance(value) ? value : null;
  const next = String(fd.get("next") ?? "");
  const path = entrance ? "/masuk/" + entrance : "/login";
  const fail = (message: string): never => redirect(path + "?" + new URLSearchParams({ e: message, next }));
  if (!email || email.length > 200 || password.length > 256) fail("salah");
  const attempts = await db.execute(sql`
    INSERT INTO login_limit(email,attempts,reset_at) VALUES (${email},1,now()+interval '15 minutes')
    ON CONFLICT(email) DO UPDATE SET
      attempts = CASE WHEN login_limit.reset_at <= now() THEN 1 ELSE login_limit.attempts + 1 END,
      reset_at = CASE WHEN login_limit.reset_at <= now() THEN now()+interval '15 minutes' ELSE login_limit.reset_at END
    WHERE login_limit.attempts < 10 OR login_limit.reset_at <= now() RETURNING email`);
  if (!attempts.length) fail("limit");
  const [a] = await db.select().from(authAccount).where(eq(authAccount.email, email));
  const valid = verifyPassword(password, a?.passwordHash ?? ("0".repeat(32) + ":" + "0".repeat(128)));
  if (!a?.active || !valid) return fail("salah");
  const codes = await rolesFromProfile(a.profileId);
  const user = { roles: effectivePortalRoles(a.roles, codes), roleCodes: codes };
  if (entrance === "admin" && !canUseAdminPortal(user)) fail("akses");
  const active = entrance ?? (sessionHome(user) === "/admin/home" ? "admin" : "member");
  await db.execute(sql`DELETE FROM login_limit WHERE email=${email}`);
  await createSession(a.id, active);
  if (a.mustChangePassword) redirect("/password?portal=" + active);
  redirect(portalDestination(active, next));
}

export async function switchPortal(fd: FormData) {
  const entrance = fd.get("entrance");
  if (!isPortalEntrance(entrance)) redirect("/login");
  const user = await getCurrentUser();
  const target = portalDestination(entrance, fd.get("next"));
  if (!user) redirect("/masuk/" + entrance + "?" + new URLSearchParams({ next: target }));
  if (entrance === "admin" && !canUseAdminPortal(user)) redirect("/masuk/admin?e=akses");
  await setCurrentPortalEntrance(entrance);
  redirect(user.mustChangePassword ? "/password?portal=" + entrance : target);
}

export async function logout() {
  const entrance = await currentPortalEntrance();
  await destroySession();
  redirect("/masuk/" + entrance);
}

export async function logoutAdmin() {
  await destroySession();
  redirect("/masuk/admin");
}
