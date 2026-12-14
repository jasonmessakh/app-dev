"use server";
import { and, eq } from "drizzle-orm";
import { db } from "../../../../db";
import { registrationSKParents, registrationSKReference } from "../../../../db/schema";
import { loadForm, saveResponse } from "../../../../lib/forms-db";
import { parseForm, str, type FormState } from "../../../../lib/form-parse";

type Answers = Record<string, string | string[]>;
const clean = (v: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === "string" || Array.isArray(x))) as Answers;

export async function submitIsian(_: FormState, fd: FormData): Promise<FormState> {
  const token = str(fd.get("token")?.toString());
  if (!token) return { ok: false, error: "Link tidak valid." };

  const [p] = await db.select({ id: registrationSKParents.id, isFill: registrationSKParents.isFill })
    .from(registrationSKParents).where(eq(registrationSKParents.token, token));

  if (p) {
    if (p.isFill) return { ok: false, error: "Form ini sudah pernah diisi." };
    const { def, versionId } = await loadForm("individu");
    const { values, errors, ok } = parseForm(def, fd);
    if (!ok) return { ok: false, error: "Ada isian yang belum benar.", fieldErrors: errors };
    const a = clean(values);
    await db.transaction(async (tx) => {
      await tx.update(registrationSKParents)
        .set({ answers: a, emailParents: str(a.email), birthdayParents: str(a.birthday), isFill: true })
        .where(and(eq(registrationSKParents.id, p.id), eq(registrationSKParents.isFill, false)));
      await saveResponse(tx, { formCode: "individu", versionId, def, subjectType: "parents", subjectId: p.id, values: a });
    });
    return { ok: true, successPath: "/terima-kasih?f=isian" };
  }

  const [r] = await db.select({ id: registrationSKReference.id, isFill: registrationSKReference.isFill })
    .from(registrationSKReference).where(eq(registrationSKReference.token, token));
  if (!r) return { ok: false, error: "Link tidak ditemukan." };
  if (r.isFill) return { ok: false, error: "Form ini sudah pernah diisi." };

  const { def, versionId } = await loadForm("referensi");
  const { values, errors, ok } = parseForm(def, fd);
  if (!ok) return { ok: false, error: "Ada isian yang belum benar.", fieldErrors: errors };
  const a = clean(values);
  await db.transaction(async (tx) => {
    await tx.update(registrationSKReference).set({ answers: a, isFill: true })
      .where(and(eq(registrationSKReference.id, r.id), eq(registrationSKReference.isFill, false)));
    await saveResponse(tx, { formCode: "referensi", versionId, def, subjectType: "reference", subjectId: r.id, values: a });
  });
  return { ok: true, successPath: "/terima-kasih?f=isian" };
}
