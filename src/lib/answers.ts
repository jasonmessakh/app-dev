import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { formAnswer, formQuestion, formResponse, formSection } from "../db/schema-forms";

export type AnswerGroup = { section: string; items: { label: string; value: string }[] };

const fmt = (v: unknown) => (Array.isArray(v) ? v.join(", ") : v == null ? "" : String(v));

/** Jawaban terbaru satu subjek, dikelompokkan per bagian dengan label pertanyaan versi saat diisi. */
export async function getAnswers(
  subjectType: "visi_misi" | "registration_sk" | "parents" | "reference", subjectId: string,
  fallback?: Record<string, unknown> | null,
): Promise<AnswerGroup[]> {
  const [resp] = await db.select({ id: formResponse.id }).from(formResponse)
    .where(and(eq(formResponse.subjectType, subjectType), eq(formResponse.subjectId, subjectId)))
    .orderBy(desc(formResponse.submittedAt)).limit(1);

  if (!resp) {
    if (!fallback) return [];
    const items = Object.entries(fallback).map(([k, v]) => ({ label: k, value: fmt(v) })).filter((x) => x.value);
    return items.length ? [{ section: "Jawaban", items }] : [];
  }

  const rows = await db.select({ section: formSection.title, label: formQuestion.label, value: formAnswer.value })
    .from(formAnswer)
    .innerJoin(formQuestion, eq(formQuestion.id, formAnswer.questionId))
    .innerJoin(formSection, eq(formSection.id, formQuestion.sectionId))
    .where(eq(formAnswer.responseId, resp.id))
    .orderBy(asc(formSection.sorting), asc(formQuestion.sorting));

  const groups: AnswerGroup[] = [];
  for (const r of rows) {
    const value = fmt(r.value);
    if (!value) continue;
    let g = groups.find((x) => x.section === r.section);
    if (!g) groups.push((g = { section: r.section, items: [] }));
    g.items.push({ label: r.label, value });
  }
  return groups;
}
