"use server";
import { redirect } from "next/navigation";
import { activateRegistration } from "../../../lib/sk-activation";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../../../db";
import { registrationSK } from "../../../db/schema";
import { daftarUlang } from "../../../db/schema-admin";
import { requireRole } from "../../../lib/auth";
import { prefillDU } from "../../../lib/daftar-ulang";

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const refresh = (id: string) => { revalidatePath(`/admin/pendaftaran/${id}`); revalidatePath("/admin/daftar-ulang"); revalidatePath("/admin"); };

/** Buat form daftar ulang (hanya untuk pendaftaran yang diterima), sudah terisi dari data lama. */
export async function buatDU(fd: FormData) {
  await requireRole(["karyawan"], "/admin");
  const id = s(fd, "id");
  if (!UUID.test(id)) return;
  const [reg] = await db.select({ status: registrationSK.status }).from(registrationSK).where(eq(registrationSK.id, id));
  if (reg?.status !== "diterima") return;
  await db.insert(daftarUlang).values({ registrationSKID: id, data: await prefillDU(id) }).onConflictDoNothing();
  refresh(id);
}

/** Aktifkan: petakan isian daftar ulang ke family, profile, dan profile_family. */
export async function aktifkanDU(fd: FormData) {
  const u = await requireRole(["karyawan"], "/admin");
  const duId = s(fd, "duId");
  if (!UUID.test(duId)) redirect("/admin/daftar-ulang?activation=state");
  const reviewFamily = s(fd, "reviewFamily");
  const reviewedAt = reviewFamily === "provision-active" ? undefined : s(fd, "reviewedAt");
  const result = await activateRegistration(duId, u.id, reviewFamily, reviewedAt);
  // A second submission or a changed decision can make this form stale.
  const registrationId = result?.registrationId ?? (await db.select({ id: daftarUlang.registrationSKID })
    .from(daftarUlang).where(eq(daftarUlang.id, duId)))[0]?.id;
  if (!registrationId) redirect("/admin/daftar-ulang?activation=state");
  refresh(registrationId);
  if (result && !result.issue) revalidatePath("/admin/persembahan");
  const issue = result ? result.issue || "ready" : "state";
  if (s(fd, "origin") === "daftar-ulang") {
    redirect(`/admin/daftar-ulang?pilih=${registrationId}&activation=${issue}#aktivasi`);
  }
  redirect(`/admin/pendaftaran/${registrationId}?activation=${issue}`);
}
