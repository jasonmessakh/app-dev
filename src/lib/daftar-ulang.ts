import { asc, eq } from "drizzle-orm";
import { db } from "../db";
import { registrationSK, registrationSKChildren, registrationSKParents, visiMisi } from "../db/schema";

export type DUPerson = { groupIds?: string[]; fullName: string; firstName: string; lastName: string; hp: string; email: string; birthDate: string; religion: string; pelayanan: string; alatMusik: string };
export type DUChild = { groupIds?: string[]; fullName: string; firstName: string; lastName: string; gender: string; birthDate: string; hp: string; email: string; persembahan: string };
export type DUData = { address: string; marriageDate: string; gereja: string; suami: DUPerson; istri: DUPerson; anak: DUChild[] };

export const PERSON_FIELDS: [Exclude<keyof DUPerson, "groupIds">, string, string][] = [
  ["fullName", "Nama lengkap", "text"], ["firstName", "Nama depan", "text"], ["lastName", "Nama belakang", "text"],
  ["hp", "No. HP/WA", "tel"], ["email", "Email", "email"], ["birthDate", "Tanggal lahir", "date"],
  ["religion", "Agama", "text"], ["pelayanan", "Pelayanan di gereja", "text"], ["alatMusik", "Alat musik yang dikuasai", "text"],
];
export const CHILD_FIELDS: [Exclude<keyof DUChild, "groupIds">, string, string][] = [
  ["fullName", "Nama lengkap", "text"], ["firstName", "Nama depan", "text"], ["lastName", "Nama belakang", "text"],
  ["gender", "Jenis kelamin", "gender"], ["birthDate", "Tanggal lahir", "date"], ["hp", "No. HP (jika ada)", "tel"], ["email", "Email (jika ada)", "email"],
  ["persembahan", "Komitmen persembahan (Rp)", "number"],
];
export const MAX_ANAK = 4;

const split = (n?: string | null) => { const p = (n ?? "").trim().split(/\s+/).filter(Boolean); return { firstName: p[0] ?? "", lastName: p.slice(1).join(" ") }; };
const v = (x: unknown) => (x == null ? "" : String(x));

/** Isi awal daftar ulang dari pendaftaran, form suami/istri, Visi Misi, dan data anak. */
export async function prefillDU(regId: string, reader: Pick<typeof db, "select"> = db): Promise<DUData> {
  const [reg] = await reader.select().from(registrationSK).where(eq(registrationSK.id, regId));
  const parents = await reader.select().from(registrationSKParents).where(eq(registrationSKParents.registrationSKID, regId));
  const kids = await reader.select().from(registrationSKChildren).where(eq(registrationSKChildren.registrationSKID, regId)).orderBy(asc(registrationSKChildren.noChild));
  const [vm] = reg?.visiMisiID ? await reader.select().from(visiMisi).where(eq(visiMisi.id, reg.visiMisiID)) : [];
  const ps = parents.find((p) => p.parentsRole === "suami");
  const pi = parents.find((p) => p.parentsRole === "istri");
  const person = (name: string, hp: unknown, email: unknown, birth: unknown): DUPerson => ({
    fullName: name, ...split(name), hp: v(hp), email: v(email), birthDate: v(birth), religion: "Kristen", pelayanan: "", alatMusik: "" });
  return {
    address: v(reg?.address || vm?.alamatLengkap), marriageDate: v(reg?.marriageDate || vm?.tglAnniversary), gereja: v(vm?.beribadahDi),
    suami: person(v(reg?.fullNameHusband || vm?.namaAyah), reg?.hpHusband || vm?.waAyah, ps?.emailParents || vm?.emailAyah, ps?.birthdayParents || vm?.tglLahirAyah),
    istri: person(v(reg?.fullNameWife || vm?.namaIbu), reg?.hpWife || vm?.waIbu, pi?.emailParents || vm?.emailIbu, pi?.birthdayParents || vm?.tglLahirIbu),
    // Hanya anak yang didaftarkan; anak yang sudah/belum terdaftar tidak ikut daftar ulang.
    anak: kids.filter((k) => k.isRegister).slice(0, MAX_ANAK).map((k) => ({ fullName: v(k.fullNameChild), ...split(k.fullNameChild), gender: v(k.gender), birthDate: v(k.birthday), hp: "", email: "", persembahan: "" })),
  };
}
