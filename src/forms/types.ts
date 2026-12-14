export type FieldType = "text" | "textarea" | "date" | "tel" | "email" | "number" | "radio" | "checkbox" | "select" | "file";

export type Field = {
  questionId?: string; // terisi bila form dibaca dari database (Form Builder)
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  options?: string[] | { label: string; value: string }[];
  optionsFrom?: string; // kategori di tabel setting
  showIf?: { name: string; equals: string };
};

export type Section = { title: string; description?: string; fields: Field[] };

export type FormDef = { id: string; title: string; intro?: string; sections: Section[] };

export const opts = (f: Field) =>
  (f.options ?? []).map((o) => (typeof o === "string" ? { label: o, value: o } : o));

export const LIKERT = ["1. Sangat tidak setuju", "2. Tidak setuju", "3. Biasa saja", "4. Setuju", "5. Sangat setuju"];
