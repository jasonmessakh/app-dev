import { str } from "./form-parse";
import type { DUChild } from "./daftar-ulang";

const normalized = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

// A birthday identifies a child together with the name. There is no age calculation or cutoff.
export function childErrors(values: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const seen = new Set<string>();
  let registered = false;
  for (let i = 1; i <= 4; i++) {
    const prefix = "anak" + i;
    const name = str(values[prefix + "Nama"]), birthday = str(values[prefix + "Lahir"]);
    const gender = str(values[prefix + "Gender"]), choice = str(values[prefix + "Daftar"]);
    if (!name && !birthday && !gender && !choice) continue;
    if (!name) errors[prefix + "Nama"] = "Isi nama anak.";
    if (choice !== "Ya" && choice !== "Tidak") errors[prefix + "Daftar"] = "Pilih Ya atau Tidak.";
    if (choice === "Ya") {
      registered = true;
      if (!birthday) errors[prefix + "Lahir"] = "Isi tanggal lahir anak yang didaftarkan.";
      if (!gender || !["Laki-laki", "Perempuan"].includes(gender)) errors[prefix + "Gender"] = "Pilih jenis kelamin.";
    }
    if (name && birthday) {
      const key = normalized(name) + "|" + birthday;
      if (seen.has(key)) errors[prefix + "Nama"] = "Anak ini sudah dicatat. Periksa nama dan tanggal lahir.";
      seen.add(key);
    }
  }
  if (!registered) errors.anak1Daftar ??= "Pilih Ya untuk minimal satu anak yang didaftarkan.";
  return errors;
}

export function sameChildren(source: Pick<DUChild, "fullName" | "birthDate">[], submitted: DUChild[]) {
  return source.length > 0 && source.length === submitted.length && source.every((child, index) =>
    normalized(child.fullName) === normalized(submitted[index]?.fullName || "") && child.birthDate === submitted[index]?.birthDate);
}
