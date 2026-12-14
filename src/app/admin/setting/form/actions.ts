"use server";
import { and, desc, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../../../../db";
import { form, formQuestion, formSection, formVersion } from "../../../../db/schema-forms";
import { requireRole } from "../../../../lib/auth";

const g = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const TYPES = ["text", "textarea", "date", "tel", "email", "number", "radio", "checkbox", "select", "file"];
const optList = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

/** Salin versi aktif menjadi draf baru. */
export async function buatDraf(fd: FormData) {
  await requireRole(["admin"], "/admin/setting/form");
  const code = g(fd, "code");
  const [f] = await db.select().from(form).where(eq(form.code, code));
  if (!f?.activeVersionId) return;
  const activeId = f.activeVersionId;
  const [draft] = await db.select({ id: formVersion.id }).from(formVersion).where(and(eq(formVersion.formId, f.id), eq(formVersion.isPublished, false)));
  if (draft) return;
  await db.transaction(async (tx) => {
    const [{ m }] = await tx.select({ m: max(formVersion.version) }).from(formVersion).where(eq(formVersion.formId, f.id));
    const [v] = await tx.insert(formVersion).values({ formId: f.id, version: (m ?? 0) + 1, note: g(fd, "note") || null }).returning();
    const secs = await tx.select().from(formSection).where(eq(formSection.versionId, activeId));
    const map = new Map<string, string>();
    for (const s of secs) {
      const [n] = await tx.insert(formSection).values({ versionId: v.id, title: s.title, description: s.description, sorting: s.sorting }).returning();
      map.set(s.id, n.id);
    }
    const qs = await tx.select().from(formQuestion).where(eq(formQuestion.versionId, activeId));
    if (qs.length) await tx.insert(formQuestion).values(qs.map(({ id: _id, versionId: _v, sectionId, ...q }) => ({ ...q, versionId: v.id, sectionId: map.get(sectionId)! })));
  });
  revalidatePath(`/admin/setting/form/${code}`);
}

export async function ubahPertanyaan(fd: FormData) {
  await requireRole(["admin"], "/admin/setting/form");
  const [q] = await db.select({ q: formQuestion, pub: formVersion.isPublished }).from(formQuestion)
    .innerJoin(formVersion, eq(formVersion.id, formQuestion.versionId)).where(eq(formQuestion.id, g(fd, "id")));
  if (!q || q.pub) return; // versi terbit tidak boleh diubah
  const locked = q.q.isLocked;
  const opts = optList(g(fd, "options"));
  await db.update(formQuestion).set({
    label: g(fd, "label") || q.q.label,
    help: g(fd, "help") || null,
    sorting: Number(g(fd, "sorting")) || q.q.sorting,
    ...(locked ? {} : {
      required: fd.get("required") === "on",
      isActive: fd.get("isActive") === "on",
      options: opts.length ? opts : null,
      optionsFrom: g(fd, "optionsFrom") || null,
    }),
  }).where(eq(formQuestion.id, q.q.id));
  revalidatePath(`/admin/setting/form/${g(fd, "code")}`);
}

export async function tambahPertanyaan(fd: FormData) {
  await requireRole(["admin"], "/admin/setting/form");
  const key = g(fd, "key").replace(/[^a-zA-Z0-9_]/g, "");
  const type = g(fd, "type");
  if (!key || !g(fd, "label") || !TYPES.includes(type)) return;
  const [sec] = await db.select({ versionId: formSection.versionId }).from(formSection).where(eq(formSection.id, g(fd, "sectionId")));
  if (!sec) return;
  const [last] = await db.select({ s: formQuestion.sorting }).from(formQuestion).where(eq(formQuestion.versionId, sec.versionId)).orderBy(desc(formQuestion.sorting)).limit(1);
  const opts = optList(g(fd, "options"));
  await db.insert(formQuestion).values({
    versionId: sec.versionId, sectionId: g(fd, "sectionId"), key, label: g(fd, "label"), type, help: g(fd, "help") || null,
    options: opts.length ? opts : null, optionsFrom: g(fd, "optionsFrom") || null,
    required: fd.get("required") === "on", sorting: (last?.s ?? 0) + 1,
  }).onConflictDoNothing();
  revalidatePath(`/admin/setting/form/${g(fd, "code")}`);
}

export async function terbitkan(fd: FormData) {
  await requireRole(["admin"], "/admin/setting/form");
  const vid = g(fd, "versionId");
  const [v] = await db.select().from(formVersion).where(eq(formVersion.id, vid));
  if (!v || v.isPublished) return;
  await db.transaction(async (tx) => {
    await tx.update(formVersion).set({ isPublished: true }).where(eq(formVersion.id, vid));
    await tx.update(form).set({ activeVersionId: vid }).where(eq(form.id, v.formId));
  });
  revalidatePath(`/admin/setting/form/${g(fd, "code")}`);
}

export async function hapusDraf(fd: FormData) {
  await requireRole(["admin"], "/admin/setting/form");
  await db.delete(formVersion).where(and(eq(formVersion.id, g(fd, "versionId")), eq(formVersion.isPublished, false)));
  revalidatePath(`/admin/setting/form/${g(fd, "code")}`);
}
