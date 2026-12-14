import { eq } from "drizzle-orm";
import { db } from "./index";
import { form, formQuestion, formSection, formVersion } from "./schema-forms";
import type { FormDef } from "../forms/types";
import { visiMisiForm } from "../forms/visi-misi";
import { pendaftaranForm } from "../forms/pendaftaran";
import { individuForm } from "../forms/individu";
import { referensiForm } from "../forms/referensi";

// Pertanyaan yang tersimpan ke kolom tabel inti -> terkunci
const lockAll = (d: FormDef) => d.sections.flatMap((s) => s.fields.map((f) => f.name));
const LOCKED: Record<string, string[]> = {
  "visi-misi": lockAll(visiMisiForm),
  pendaftaran: lockAll(pendaftaranForm),
  individu: ["email", "birthday"],
  referensi: [],
};

async function seedForm(def: FormDef) {
  const [exists] = await db.select({ id: form.id }).from(form).where(eq(form.code, def.id));
  if (exists) { console.log(`- ${def.id}: sudah ada, dilewati`); return; }

  await db.transaction(async (tx) => {
    const [f] = await tx.insert(form).values({ code: def.id, title: def.title, intro: def.intro }).returning();
    const [v] = await tx.insert(formVersion).values({ formId: f.id, version: 1, isPublished: true, note: "Migrasi dari FlutterFlow" }).returning();
    let q = 0;
    for (const [i, s] of def.sections.entries()) {
      const [sec] = await tx.insert(formSection).values({ versionId: v.id, title: s.title, description: s.description, sorting: i + 1 }).returning();
      for (const fl of s.fields) {
        const locked = LOCKED[def.id].includes(fl.name);
        await tx.insert(formQuestion).values({
          versionId: v.id, sectionId: sec.id, key: fl.name, label: fl.label, type: fl.type, help: fl.help,
          options: fl.options ? fl.options.map((o) => (typeof o === "string" ? o : o.label)) : null,
          optionsFrom: fl.optionsFrom, required: !!fl.required, showIf: fl.showIf, sorting: ++q,
          isLocked: locked, coreColumn: locked ? fl.name : null,
        });
      }
    }
    await tx.update(form).set({ activeVersionId: v.id }).where(eq(form.id, f.id));
    console.log(`+ ${def.id}: ${q} pertanyaan`);
  });
}

async function main() {
  for (const d of [visiMisiForm, pendaftaranForm, individuForm, referensiForm]) await seedForm(d);
  console.log("Seed form selesai");
  process.exit(0);
}
main();
