import { ROLES } from "../db/reference-data";
import type { Role } from "../db/schema-auth";

export const portalToProfile: Record<Role, string> = {
  admin: "superadmin", karyawan: "admin_bpe", interviewer: "pewawancara", anggota: "anggota",
};

export function effectivePortalRoles(legacy: Role[], codes: string[]): Role[] {
  const mapped = (Object.keys(portalToProfile) as Role[]).filter(r => codes.includes(portalToProfile[r]));
  return [...new Set([...legacy, ...mapped])];
}

export const portalRoleLabels: Record<Role, string> = {
  admin: "Super Admin", karyawan: "Admin BPE", interviewer: "Pewawancara SK", anggota: "Anggota",
};

type SessionRoles = { roles: Role[]; roleCodes: string[] };
export type PortalEntrance = "member" | "staff" | "admin";

export function isPortalEntrance(value: unknown): value is PortalEntrance {
  return value === "member" || value === "staff" || value === "admin";
}

// Kode lama "karyawan" di akun berarti BPE. Kode "karyawan" di profil berarti pegawai HR.
export function canManageSk(user: SessionRoles) {
  return user.roles.includes("admin") || user.roles.includes("karyawan");
}

export function canManageHr(user: SessionRoles) {
  return user.roles.includes("admin") || user.roleCodes.includes("hrd");
}

export function canUseAdminPortal(user: SessionRoles) {
  return canManageSk(user) || canManageHr(user);
}

export function hasMemberAssignment(user: SessionRoles) {
  return user.roles.includes("anggota") || user.roles.includes("interviewer") ||
    ROLES.some(role => role.kelompok === "member" && user.roleCodes.includes(role.code));
}

export function hasHrAssignment(user: SessionRoles) {
  return user.roleCodes.some(code => ["karyawan", "atasan_1", "atasan_2", "hrd"].includes(code));
}

export function sessionHome(user: SessionRoles) {
  return canUseAdminPortal(user) ? "/admin/home" : "/portal";
}

function pathWithin(path: string, root: string) {
  return path === root || path.startsWith(root + "/");
}

export function isDesktopPath(path: string) {
  const [pathname] = path.split(/[?#]/);
  return pathWithin(pathname, "/admin") || pathWithin(pathname, "/hr/admin");
}

export function portalDestination(entrance: PortalEntrance, requested: unknown) {
  const fallback = entrance === "admin" ? "/admin/home" : "/portal";
  if (typeof requested !== "string" || !requested.startsWith("/") || requested.startsWith("//") || /[\\\u0000-\u001f]/.test(requested)) return fallback;
  const url = new URL(requested, "https://eunike.invalid");
  const path = url.pathname;
  if (path === "/password") return "/password?portal=" + entrance;
  if (isDesktopPath(path) !== (entrance === "admin")) return fallback;
  if (entrance !== "admin") {
    const mobileRoots = ["/portal", "/staf", "/hr", "/wawancara", "/kalender", "/profil"];
    if (!mobileRoots.some(root => pathWithin(path, root))) return fallback;
  }
  if (path === "/staf" && !url.search) return "/portal";
  return path + url.search;
}
