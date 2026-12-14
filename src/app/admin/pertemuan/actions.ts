"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { cancelMeeting, parseTarget, MeetingAdminError } from "@/member-attendance/meeting-admin";

export async function cancelMeetingAction(_: { ok: boolean; message: string }, data: FormData) {
  const user = await requireRole(["admin"], "/admin/pertemuan");
  try {
    const target = parseTarget(data.get("jenis"),data.get("id"));
    const reason = data.get("reason");
    await cancelMeeting(user,target,typeof reason === "string" ? reason : "",
      data.get("confirm") === "on",String(data.get("stamp") ?? ""));
  } catch (error) {
    if (error instanceof MeetingAdminError) return { ok: false, message: error.message };
    throw error;
  }
  revalidatePath("/admin/pertemuan", "layout");
  revalidatePath("/admin/bor", "layout");
  revalidatePath("/admin/absensi-anggota");
  revalidatePath("/portal/absensi-anggota", "layout");
  revalidatePath("/portal/bor", "layout");
  revalidatePath("/kalender");
  revalidatePath("/admin/kalender");
  revalidatePath("/portal");
  return { ok: true, message: "Pertemuan dibatalkan dan riwayat tersimpan." };
}
