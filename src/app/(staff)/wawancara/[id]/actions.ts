"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../../../../db";
import { interviewSchedule } from "../../../../db/schema-auth";
import { requireRole } from "../../../../lib/auth";

const REKOM = ["direkomendasikan", "dipertimbangkan", "tidak_direkomendasikan"];

export async function simpanCatatan(fd: FormData) {
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return;
  const desktop = fd.get("surface") === "admin";
  const root = desktop ? "/admin/wawancara" : "/wawancara";
  const u = await requireRole(desktop ? ["admin"] : ["interviewer"], `${root}/${id}`);
  const where = and(eq(interviewSchedule.id, id), desktop ? undefined : eq(interviewSchedule.interviewerId, u.id));
  const [iv] = await db.select({ status: interviewSchedule.status }).from(interviewSchedule).where(where);
  if (!iv) return;

  const rec = String(fd.get("recommendation") ?? "");
  await db.update(interviewSchedule).set({
    notes: String(fd.get("notes") ?? "").slice(0, 10000) || null,
    recommendation: REKOM.includes(rec) ? rec : null,
    status: fd.get("selesai") ? "selesai" : iv.status === "batal" ? "batal" : "terjadwal",
  }).where(where);
  revalidatePath(`/wawancara/${id}`);
  revalidatePath("/wawancara");
  revalidatePath("/admin/wawancara");
  revalidatePath(`/admin/wawancara/${id}`);
  revalidatePath("/portal");
}
