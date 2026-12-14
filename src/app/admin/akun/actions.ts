"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { transaction } from "@/hr/db";
import { savePortalRoles } from "@/db/portal-account";
import { hashPassword, requireRole } from "../../../lib/auth";
import { accountResultPath, isPortalRole } from "./role-filter";

export async function buatAkun(fd: FormData) {
  await requireRole(["admin"], "/admin/akun");
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const pw = String(fd.get("password") ?? "");
  const name = String(fd.get("name") ?? "").trim();
  const filter = fd.get("roleFilter");
  const roles = fd.getAll("roles").filter(isPortalRole);
  if (!email || !name || pw.length < 8) redirect(accountResultPath("isian", filter, undefined, fd));
  const created = await transaction(async c => {
    const added = await c.query("INSERT INTO auth_account(email,name,phone,password_hash,roles,must_change_password) VALUES($1,$2,$3,$4,$5,true) ON CONFLICT(email) DO NOTHING RETURNING id",
      [email,name,String(fd.get("phone") ?? "") || null,hashPassword(pw),JSON.stringify(roles)]);
    if (!added.rowCount) return false;
    await savePortalRoles(c, added.rows[0].id, roles);
    return true;
  });
  revalidatePath("/admin/akun");
  redirect(created ? accountResultPath("dibuat", filter, roles, fd) : accountResultPath("sudah-ada", filter, undefined, fd));
}

export async function ubahAkun(fd: FormData) {
  const actor = await requireRole(["admin"], "/admin/akun");
  const id = String(fd.get("id"));
  const pw = String(fd.get("password") ?? "");
  const filter = fd.get("roleFilter");
  const roles = fd.getAll("roles").filter(isPortalRole);
  if (pw && pw.length < 8) redirect(accountResultPath("sandi", filter, undefined, fd));
  await transaction(c => savePortalRoles(c, id, roles, pw || undefined, actor.id));
  revalidatePath("/admin/akun");
  redirect(accountResultPath("disimpan", filter, roles, fd));
}
