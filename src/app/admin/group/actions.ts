"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { GroupError, mutateGroup } from "@/group-management/service";

export async function submitChange(_: { ok: boolean; message: string }, data: FormData) {
  const field = (name: string) => {
    const value = data.get(name);
    return typeof value === "string" ? value.trim() : undefined;
  };
  const action = field("action") ?? "";
  const policyChange = action === "setAttendancePolicy";
  const user = await requireRole(policyChange ? ["admin"] : ["karyawan"], policyChange ? "/admin/group/tipe" : "/admin/group");
  try {
    await mutateGroup(user, {
      action, groupId: field("groupId"), typeId: field("typeId"),
      profileId: field("profileId"), destinationId: field("destinationId"), name: field("name"),
      status: field("status"), reason: field("reason"), active: field("active") === "true" ? true : field("active") === "false" ? false : undefined,
      endOfficer: field("endOfficer") === "on", confirmLast: field("confirmLast") === "on",
      policyClass: field("policyClass"), policyRoster: field("policyRoster"), policyVersion: field("policyVersion"),
    });
  } catch (error) {
    if (error instanceof GroupError) return { ok: false, message: error.message };
    throw error;
  }
  revalidatePath("/admin/group", "layout");
  revalidatePath("/admin/absensi-anggota");
  revalidatePath("/portal/absensi-anggota");
  revalidatePath("/portal");
  return { ok: true, message: "Perubahan tersimpan." };
}
