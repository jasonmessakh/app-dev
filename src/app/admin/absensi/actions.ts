"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "../../../db";
import { attendanceSession } from "../../../db/schema-admin";
import { requireRole } from "../../../lib/auth";
import { saveAttendance } from "@/lib/attendance";
import { parseLocal } from "../../../lib/wa";

export async function buatSesi(fd: FormData) {
  await requireRole(["karyawan"], "/admin");
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  if (!g("title") || !g("startsAt")) return;
  const [s] = await db.insert(attendanceSession).values({ title: g("title"), startsAt: parseLocal(g("startsAt")), location: g("location") || null, sk: g("sk") || null, notes: g("notes") || null }).returning({ id: attendanceSession.id });
  redirect(`/admin/absensi/${s.id}`);
}

export async function hapusSesi(fd: FormData) {
  await requireRole(["admin"], "/admin");
  await db.delete(attendanceSession).where(eq(attendanceSession.id, String(fd.get("id"))));
  redirect("/admin/absensi");
}

export async function simpanAbsen(fd: FormData) {
  const mobile = fd.get("surface") === "mobile";
  const u = await requireRole(["karyawan"], mobile ? "/staf/absensi" : "/admin");
  const sessionId = String(fd.get("sessionId") ?? "");
  if (mobile && !u.roles.includes("karyawan")) redirect("/portal");
  const saved = await saveAttendance(fd, sessionId, u.id);
  if (!saved) redirect(mobile ? "/staf/absensi?hasil=berubah" : "/admin/absensi?hasil=berubah");
  revalidatePath("/admin/absensi");
  revalidatePath(`/admin/absensi/${sessionId}`);
  revalidatePath(`/staf/absensi/${sessionId}`);
  if (mobile) redirect(`/staf/absensi/${sessionId}?hasil=tersimpan`);
}
