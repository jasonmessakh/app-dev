"use server";

import { revalidatePath } from "next/cache";
import { requireMobileUser } from "@/components/mobile-shell";
import { checkInQr, QrMeetingError } from "@/member-attendance/qr-meetings";

export async function checkInQrAction(payload: string): Promise<{ok:boolean; message:string}> {
  const user = await requireMobileUser("/portal/scan-qr");
  try {
    const saved = await checkInQr(user.id,payload);
    revalidatePath("/portal/absensi-anggota/" + saved.sessionId);
    revalidatePath("/admin/absensi-anggota");
    return {ok:true,message:saved.already ? "Kehadiran Anda sudah tercatat." : "Kehadiran Anda berhasil dicatat."};
  } catch(error) {
    if (error instanceof QrMeetingError) return {ok:false,message:error.message};
    throw error;
  }
}
