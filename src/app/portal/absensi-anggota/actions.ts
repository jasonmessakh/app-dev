"use server";

import { revalidatePath } from "next/cache";
import { requireMobileUser } from "@/components/mobile-shell";
import { AttendanceError, saveAttendance, startSession } from "@/lib/member-attendance";

const home = "/portal/absensi-anggota";
type Result = { ok: true; sessionId: string } | { ok: false; message: string };
const noAccess: Result = { ok: false, message: "Profil Anda belum terhubung dengan grup." };

export async function createSessionAction(
  groupId: string,
  input: Parameters<typeof startSession>[2],
): Promise<Result> {
  const user = await requireMobileUser(home);
  if (!user.profileId) return noAccess;
  try {
    const sessionId = await startSession(user.profileId, groupId, input);
    revalidatePath(home);
    return { ok: true, sessionId };
  } catch (error) {
    if (error instanceof AttendanceError) return { ok: false, message: error.message };
    throw error;
  }
}

export async function saveEntriesAction(
  sessionId: string,
  changes: Parameters<typeof saveAttendance>[2],
  guests: Parameters<typeof saveAttendance>[3] = [],
): Promise<Result> {
  const user = await requireMobileUser(home);
  if (!user.profileId) return noAccess;
  try {
    await saveAttendance(user.profileId, sessionId, changes, guests);
    revalidatePath(home);
    revalidatePath(home + "/" + sessionId);
    return { ok: true, sessionId };
  } catch (error) {
    if (error instanceof AttendanceError) return { ok: false, message: error.message };
    throw error;
  }
}
