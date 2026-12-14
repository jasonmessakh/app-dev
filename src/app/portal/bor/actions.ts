"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMobileUser } from "@/components/mobile-shell";
import { borMessage, saveBorMarks, startBorMeeting, type BorMark } from "@/bor/service";

export async function startBor(_:string,data:FormData) {
  const actor = await requireMobileUser("/portal/bor");
  const field = (key:string) => String(data.get(key) ?? "");
  const classId = field("classId");
  let session: string;
  try {
    session = await startBorMeeting(actor,classId,{requestId:field("requestId"),date:field("date"),
      expectedCount:Number(field("count")),title:field("title"),counted:field("counted")==="on"});
  } catch(e) { return borMessage(e); }
  revalidatePath("/portal/bor/"+classId);
  revalidatePath("/admin/absensi-anggota");
  redirect("/portal/bor/sesi/"+session);
}
export async function recordBor(meetingId:string,changes:BorMark[]) {
  const actor = await requireMobileUser("/portal/bor");
  try { await saveBorMarks(actor,meetingId,changes); }
  catch(e) { return {ok:false,message:borMessage(e)}; }
  revalidatePath("/portal/bor/sesi/"+meetingId);
  revalidatePath("/admin/absensi-anggota");
  return {ok:true,message:"Absensi tersimpan."};
}
