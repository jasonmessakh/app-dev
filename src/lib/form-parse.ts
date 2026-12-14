import type { FormDef } from "../forms/types";

export type FormState = { ok: boolean; successPath?: string; error?: string; fieldErrors?: Record<string, string> };

/** Validasi ulang di server berdasarkan definisi form yang sama dengan UI. */
export function parseForm(def: FormDef, fd: FormData) {
  const values: Record<string, string | string[] | File | null> = {};
  const errors: Record<string, string> = {};
  const raw = (n: string) => (fd.get(n) ?? "").toString().trim();

  for (const s of def.sections) for (const f of s.fields) {
    if (f.showIf && raw(f.showIf.name) !== f.showIf.equals) continue;
    if (f.type === "checkbox") values[f.name] = fd.getAll(f.name).map(String);
    else if (f.type === "file") { const file = fd.get(f.name); values[f.name] = file instanceof File && file.size > 0 ? file : null; }
    else values[f.name] = raw(f.name);

    const v = values[f.name];
    const empty = v == null || v === "" || (Array.isArray(v) && v.length === 0);
    if (f.required && empty) errors[f.name] = "Wajib diisi";
    else if (!empty && f.type === "email" && !/^\S+@\S+\.\S+$/.test(v as string)) errors[f.name] = "Format email tidak valid";
    else if (!empty && f.type === "tel" && !/^\+?\d{9,15}$/.test((v as string).replace(/[\s-]/g, ""))) errors[f.name] = "Nomor tidak valid";
  }
  return { values, errors, ok: Object.keys(errors).length === 0 };
}

export const str = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);
export const tel = (v: unknown) => { const s = str(v); if (!s) return null; const d = s.replace(/\D/g, ""); return d.startsWith("0") ? "62" + d.slice(1) : d; };
