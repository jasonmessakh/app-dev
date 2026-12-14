import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "../db";
import { setting } from "../db/schema";
import type { FormDef } from "../forms/types";

/** Isi opsi dropdown/radio dari tabel setting sesuai `optionsFrom`. */
export async function withSettingOptions(def: FormDef): Promise<FormDef> {
  const cats = [...new Set(def.sections.flatMap((s) => s.fields.map((f) => f.optionsFrom).filter(Boolean)))] as string[];
  if (!cats.length) return def;
  const rows = await db.select().from(setting)
    .where(and(inArray(setting.category, cats), eq(setting.isActive, true))).orderBy(asc(setting.sorting));
  return { ...def, sections: def.sections.map((s) => ({ ...s, fields: s.fields.map((f) =>
    f.optionsFrom ? { ...f, options: rows.filter((r) => r.category === f.optionsFrom).map((r) => ({ label: r.label, value: r.id })) } : f) })) };
}
