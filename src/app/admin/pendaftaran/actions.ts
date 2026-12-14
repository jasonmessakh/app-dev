"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../../../db";

import { registrationSK } from "../../../db/schema";
import { authAccount, interviewSchedule } from "../../../db/schema-auth";
import { interviewerAccess } from "@/db/interviewer-access";
import { requireRole } from "../../../lib/auth";
import { parseLocal } from "../../../lib/wa";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const STATUS_KEPUTUSAN = ["diterima", "ditolak", "diajukan"] as const;
const UUID = /^[0-9a-f-]{36}$/i;

/** Simpan keputusan admin (Terima / Tolak / Reset) ke pendaftaran yang benar. */
export async function setStatus(fd: FormData) {
  await requireRole(["karyawan"], "/admin");
  const id = s(fd, fd.has("registrationId") ? "registrationId" : "id");
  const status = s(fd, "status");
  if (!UUID.test(id)) return;
  if (!(STATUS_KEPUTUSAN as readonly string[]).includes(status)) return;
  const updated = await db.update(registrationSK).set({ status }).where(eq(registrationSK.id, id)).returning({ id: registrationSK.id });
  if (!updated.length) return;
  revalidatePath(`/admin/pendaftaran/${id}`);
  revalidatePath("/admin/pendaftaran");
  revalidatePath("/admin");
}

export async function jadwalkan(fd: FormData) {
  await requireRole(["karyawan"], "/admin");
  const id = s(fd, "id"); const at = s(fd, "scheduledAt"); const pw = s(fd, "interviewerId");
  if (!at || !UUID.test(pw) || !UUID.test(id)) return;
  const [account] = await db.select({ profileId: authAccount.profileId }).from(authAccount).where(and(eq(authAccount.id,pw),interviewerAccess()));
  if (!account) return;
  await db.insert(interviewSchedule).values({
    registrationSKID: id, interviewerId: pw, interviewerProfileId: account.profileId, scheduledAt: parseLocal(at), mode: s(fd, "mode") === "online" ? "online" : "onsite",
    location: s(fd, "location") || null, meetingLink: s(fd, "meetingLink") || null,
  });
  revalidatePath(`/admin/pendaftaran/${id}`);
}

export async function batalkanJadwal(fd: FormData) {
  await requireRole(["karyawan"], "/admin");
  await db.update(interviewSchedule).set({ status: "batal" }).where(eq(interviewSchedule.id, s(fd, "ivId")));
  revalidatePath(`/admin/pendaftaran/${s(fd, "id")}`);
}
