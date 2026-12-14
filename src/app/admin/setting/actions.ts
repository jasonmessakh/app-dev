"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../../../db";
import { setting } from "../../../db/schema";
import { requireRole } from "../../../lib/auth";

const g = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function tambahSetting(fd: FormData) {
  await requireRole(["admin"], "/admin/setting");
  if (!g(fd, "category") || !g(fd, "label")) return;
  await db.insert(setting).values({ category: g(fd, "category"), label: g(fd, "label"), sorting: Number(g(fd, "sorting")) || 0 });
  revalidatePath("/admin/setting");
}

export async function ubahSetting(fd: FormData) {
  await requireRole(["admin"], "/admin/setting");
  const id = g(fd, "id");
  if (fd.get("hapus")) await db.delete(setting).where(eq(setting.id, id));
  else if (g(fd, "label")) await db.update(setting).set({ label: g(fd, "label"), isActive: fd.get("isActive") === "on" }).where(eq(setting.id, id));
  revalidatePath("/admin/setting");
}
