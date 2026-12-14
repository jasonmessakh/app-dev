import type { Role } from "../../../db/schema-auth";
import { effectivePortalRoles, portalRoleLabels } from "../../../lib/portal-roles";

export const portalRoles = Object.keys(portalRoleLabels) as Role[];

export function isPortalRole(value: unknown): value is Role {
  return typeof value === "string" && Object.hasOwn(portalRoleLabels, value);
}

export function accountsWithRole<T extends { roles: Role[]; codes: string[] }>(rows: T[], filter: Role | undefined) {
  return rows.map(row => ({ ...row, access: effectivePortalRoles(row.roles, row.codes) }))
    .filter(account => !filter || account.access.includes(filter));
}

export function accountResultPath(result: string, filter: unknown, savedRoles?: Role[], form?: FormData) {
  const query = new URLSearchParams({ hasil: result });
  if (isPortalRole(filter)) {
    query.set("role", filter);
    if (savedRoles && !savedRoles.includes(filter)) query.set("diLuarFilter", "1");
  }
  const sort = form?.get("sort");
  const dir = form?.get("dir");
  if (typeof sort === "string" && ["name", "email", "roles", "hr"].includes(sort)) {
    query.set("sort", sort);
    query.set("dir", dir === "desc" ? "desc" : "asc");
  }
  return "/admin/akun?" + query.toString();
}
