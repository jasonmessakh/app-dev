"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../../../db";
import { persembahan } from "../../../db/schema-admin";
import { requireRole } from "../../../lib/auth";
import { geserPeriode, PERIODE_RE } from "../../../lib/periode";

const UUID = /^[0-9a-f-]{36}$/i;
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** Simpan / ubah nominal persembahan satu anak untuk satu periode. */
export async function simpanPersembahan(fd: FormData) {
  await requireRole(["karyawan"], "/admin/persembahan");
  const profileID = s(fd, "profileID"), periode = s(fd, "periode");
  if (!UUID.test(profileID) || !PERIODE_RE.test(periode)) return;
  const raw = s(fd, "jumlah").replace(/\D/g, "");
  const jumlah = raw ? Math.min(parseInt(raw, 10), 2_000_000_000) : null;
  const status = s(fd, "status") === "nonaktif" ? "nonaktif" : "aktif";
  await db.insert(persembahan).values({ periode, profileID, jumlahKomitmenPersembahan: jumlah, status })
    .onConflictDoUpdate({ target: [persembahan.periode, persembahan.profileID], set: { jumlahKomitmenPersembahan: jumlah, status } });
  revalidatePath("/admin/persembahan");
}

/** Salin nominal dari periode sebelumnya ke periode ini (yang sudah ada tidak ditimpa). */
export async function salinPeriodeSebelumnya(fd: FormData) {
  await requireRole(["karyawan"], "/admin/persembahan");
  const periode = s(fd, "periode");
  if (!PERIODE_RE.test(periode)) return;
  const lama = await db.select().from(persembahan).where(eq(persembahan.periode, geserPeriode(periode, -1)));
  if (lama.length) await db.insert(persembahan).values(lama.map((x) => ({
    periode, profileID: x.profileID, virtualAccount: x.virtualAccount, jumlahKomitmenPersembahan: x.jumlahKomitmenPersembahan, status: x.status,
  }))).onConflictDoNothing();
  revalidatePath("/admin/persembahan");
}
