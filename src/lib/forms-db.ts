import { and, asc, eq } from "drizzle-orm";
import { db } from "../db";
import { form, formAnswer, formQuestion, formResponse, formSection } from "../db/schema-forms";
import type { Field, FormDef } from "../forms/types";
import { visiMisiForm } from "../forms/visi-misi";
import { pendaftaranForm } from "../forms/pendaftaran";
import { individuForm } from "../forms/individu";
import { referensiForm } from "../forms/referensi";
import { withSettingOptions } from "./settings";

const FALLBACK: Record<string, FormDef> = {
  "visi-misi": visiMisiForm, pendaftaran: pendaftaranForm, individu: individuForm, referensi: referensiForm,
};

/** Ambil form versi aktif dari Form Builder; jika belum di-seed, pakai definisi di kode. */
export async function loadForm(code: string): Promise<{ def: FormDef; versionId: string | null }> {
  const [f] = await db.select().from(form).where(eq(form.code, code));
  if (!f?.activeVersionId) return { def: await withSettingOptions(FALLBACK[code]), versionId: null };

  const vid = f.activeVersionId;
  const secs = await db.select().from(formSection).where(eq(formSection.versionId, vid)).orderBy(asc(formSection.sorting));
  const qs = await db.select().from(formQuestion)
    .where(and(eq(formQuestion.versionId, vid), eq(formQuestion.isActive, true))).orderBy(asc(formQuestion.sorting));

  const def: FormDef = {
    id: code, title: f.title, intro: f.intro ?? undefined,
    sections: secs.map((s) => ({
      title: s.title, description: s.description ?? undefined,
      fields: qs.filter((q) => q.sectionId === s.id).map((q): Field => ({
        questionId: q.id, name: q.key, label: q.label, type: q.type as Field["type"], required: q.required,
        help: q.help ?? undefined, options: q.options ?? undefined, optionsFrom: q.optionsFrom ?? undefined,
        showIf: q.showIf ?? undefined,
      })),
    })).filter((s) => s.fields.length > 0),
  };
  return { def: await withSettingOptions(def), versionId: vid };
}

type Exec = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Simpan semua jawaban per pertanyaan, terikat ke versi form. */
export async function saveResponse(exec: Exec, p: {
  formCode: string; versionId: string | null; def: FormDef;
  subjectType: "visi_misi" | "registration_sk" | "parents" | "reference"; subjectId: string;
  values: Record<string, unknown>;
}) {
  if (!p.versionId) return;
  const rows = p.def.sections.flatMap((s) => s.fields)
    .filter((f) => f.questionId && (typeof p.values[f.name] === "string" || Array.isArray(p.values[f.name])))
    .map((f) => ({ questionId: f.questionId!, key: f.name, value: p.values[f.name] as string | string[] }));
  const [r] = await exec.insert(formResponse).values({
    formCode: p.formCode, versionId: p.versionId, subjectType: p.subjectType, subjectId: p.subjectId,
  }).returning({ id: formResponse.id });
  if (rows.length) await exec.insert(formAnswer).values(rows.map((x) => ({ ...x, responseId: r.id })));
}
