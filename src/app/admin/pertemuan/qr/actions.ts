"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { AttendanceError } from "@/lib/member-attendance";
import { createQrMeeting, QrMeetingError, type MeetingTarget } from "@/member-attendance/qr-meetings";

export async function submitQr(_: {message:string}, data: FormData) {
  const route = "/admin/pertemuan/qr";
  const actor = await requireRole(["admin"],route);
  const field = (key: string) => String(data.get(key) ?? "");
  const mode = field("mode");
  if (mode!=="groups" && mode!=="type") return {message:"Pilih cakupan pertemuan."};
  const target:MeetingTarget = mode==="type" ? {mode,typeId:field("typeId")} : {mode,groupIds:data.getAll("groupId").map(String)};
  let id: string;
  try {
    id = await createQrMeeting(actor.id,{requestId:field("requestId"),title:field("title"),date:field("date"),
      opens:field("opens"),closes:field("closes"),counted:data.get("counted")==="on",target});
  } catch(error) {
    if (error instanceof QrMeetingError || error instanceof AttendanceError) return {message:error.message};
    throw error;
  }
  revalidatePath(route);
  revalidatePath("/admin/pertemuan");
  revalidatePath("/portal/absensi-anggota");
  revalidatePath("/admin/absensi-anggota");
  redirect(route+"/"+id);
}
