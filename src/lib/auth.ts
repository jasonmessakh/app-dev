import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "../db";
import { authAccount, authSession, type Role } from "../db/schema-auth";
import { profileRole } from "../db/schema-core";

import { canUseAdminPortal, effectivePortalRoles, isDesktopPath, isPortalEntrance, type PortalEntrance } from "./portal-roles";

export async function rolesFromProfile(profileId: string | null): Promise<string[]> {
  if (!profileId) return [];
  const rows = await db.select({ code: profileRole.roleCode }).from(profileRole).where(eq(profileRole.profileID, profileId));
  return rows.map((r) => r.code);
}

const COOKIE = "eunike_session";
const DAYS = 30;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export { hashPassword, verifyPassword } from "./password";

export async function currentPortalEntrance(): Promise<PortalEntrance> {
  const value = (await cookies()).get("eunike_portal")?.value;
  return isPortalEntrance(value) ? value : "member";
}

// Preferensi navigasi. Otorisasi selalu diperiksa kembali dari sesi dan peran.
export async function setCurrentPortalEntrance(entrance: PortalEntrance) {
  (await cookies()).set("eunike_portal", entrance, {
    httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: DAYS * 86400,
  });
}

export async function createSession(accountId: string, entrance: PortalEntrance = "member") {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + DAYS * 86400_000);
  await db.insert(authSession).values({ tokenHash: sha(token), accountId, expiresAt });
  const jar = await cookies();
  await setCurrentPortalEntrance(entrance);
  jar.set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: expiresAt,
  });
}

export type CurrentUser = { id: string; name: string; email: string; roles: Role[]; roleCodes: string[]; profileId: string | null; mustChangePassword: boolean };

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await db.select({ id: authAccount.id, name: authAccount.name, email: authAccount.email, roles: authAccount.roles, profileId: authAccount.profileId, mustChangePassword: authAccount.mustChangePassword })
    .from(authSession).innerJoin(authAccount, eq(authAccount.id, authSession.accountId))
    .where(and(eq(authSession.tokenHash, sha(token)), gt(authSession.expiresAt, new Date()), eq(authAccount.active, true)));
  if (!u) return null;
  // Transisi: gabungan peran lama (auth_account.roles) + peran baru (profile_role).
  const roleCodes = await rolesFromProfile(u.profileId);
  return { ...u, roleCodes, roles: effectivePortalRoles(u.roles, roleCodes) };
}

export const isAdmin = (u: CurrentUser) => u.roles.includes("admin");

/** Wajib login dan punya salah satu peran (admin selalu boleh). */
export async function requireRole(roles: Role[], next = "/") {
  const u = await getCurrentUser();
  const entrance = isDesktopPath(next) ? "admin" : "staff";
  if (!u) redirect(`/masuk/${entrance}?next=${encodeURIComponent(next)}`);
  if (u.mustChangePassword) redirect(`/password?portal=${entrance}`);
  if (!isAdmin(u) && !roles.some((r) => u.roles.includes(r))) redirect(`/masuk/${entrance}?e=akses`);
  return u;
}

export async function requireAdminPortal(next = "/admin/home") {
  const user = await getCurrentUser();
  if (!user) redirect(`/masuk/admin?next=${encodeURIComponent(next)}`);
  if (!canUseAdminPortal(user)) redirect("/masuk/admin?e=akses");
  if (user.mustChangePassword) redirect("/password?portal=admin");
  return user;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(authSession).where(eq(authSession.tokenHash, sha(token)));
  jar.delete(COOKIE);
  jar.delete("eunike_portal");
}
