import { and, eq, sql } from "drizzle-orm";
import type { db } from "../db";
import { registrationSK, setting, visiMisi } from "../db/schema";
import { familyRosterCtes } from "../group-management/family-roster";
import type { CurrentUser } from "./auth";
import type { FormDef } from "../forms/types";

type Reader = Pick<typeof db, "execute" | "select">;
export const registrationHome = "/portal/pendaftaran-anak";
export const ageNote = "Pendaftaran SK Anak Balita ditujukan bagi anak yang belum berusia 5 tahun.";
export const uuidSK = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export type Household = {
  id: string; name: string; address: string; anniversary: string;
  parents: Array<{role: "ayah" | "ibu"; id: string; name: string; email: string; phone: string; birthday: string}>;
};

// Reuse the same verified family links as attendance and companion reconciliation.
export async function parentHousehold(reader: Reader, profileId: string): Promise<Household | null> {
  const rows = await reader.execute<{id: string; name: string; address: string; anniversary: string; role: "ayah" | "ibu";
    person: string; fullName: string; email: string; phone: string; birthday: string}>(sql`
    WITH ${sql.raw(familyRosterCtes)}
    SELECT f.id, coalesce(f.family_name,'') AS name, coalesce(f.family_address,'') AS address,
      coalesce(f.marriage_date::text,'') AS anniversary, fp.parent_role AS role, p.id AS person,
      trim(p.full_name) AS "fullName", coalesce(a.email,p.profile_email,'') AS email,
      coalesce(nullif(p.profile_hp,''),a.phone,'') AS phone, coalesce(p.birthday::text,'') AS birthday
    FROM family_parents me JOIN family f ON f.id=me.family_id
    JOIN family_parents fp ON fp.family_id=f.id JOIN profile p ON p.id=fp.parent_id
    LEFT JOIN auth_account a ON a.profile_id=p.id
    WHERE me.parent_id=${profileId} ORDER BY fp.parent_role`);
  if (!rows.length || rows.some(r => !r.fullName || r.id !== rows[0].id) ||
      new Set(rows.map(r => r.role)).size !== rows.length) return null;
  const { id, name, address, anniversary } = rows[0];
  return { id, name, address, anniversary, parents: rows.map(r => ({
    role: r.role, id: r.person, name: r.fullName, email: r.email, phone: r.phone, birthday: r.birthday,
  })) };
}

export async function memberHousehold(reader: Reader, user: CurrentUser | null) {
  if (!user?.profileId || user.mustChangePassword || !user.roles.includes("anggota")) return null;
  return parentHousehold(reader, user.profileId);
}

export async function applicationOwner(reader: Reader, registrationId: string) {
  const [row] = await reader.select({familyId: visiMisi.familyId, owner: visiMisi.ownerProfileId,
    period: visiMisi.periodId, status: registrationSK.status})
    .from(registrationSK).innerJoin(visiMisi, eq(visiMisi.id, registrationSK.visiMisiID))
    .where(eq(registrationSK.id, registrationId));
  return row?.familyId && row.owner ? { ...row, familyId: row.familyId, owner: row.owner } : null;
}

export async function ownsApplication(reader: Reader, user: CurrentUser | null, link: {familyId: string; owner: string}) {
  return user?.profileId === link.owner && (await memberHousehold(reader, user))?.id === link.familyId;
}

export async function activePeriod(reader: Reader, id: string) {
  if (!uuidSK.test(id)) return null;
  const [period] = await reader.select({id: setting.id, label: setting.label}).from(setting)
    .where(and(eq(setting.id, id), eq(setting.category, "periode_sk"), eq(setting.isActive, true))).for("share");
  return period ?? null;
}

export type Parents = "ayah" | "ibu" | "keduanya";
export function parentMode(value: unknown): Parents {
  return value === "ayah" || value === "ibu" ? value : "keduanya";
}
export function registrationMode(vm: {namaAyah: string; namaIbu: string} | undefined, choice: unknown): Parents {
  if (!vm) return parentMode(choice);
  return !vm.namaAyah ? "ibu" : !vm.namaIbu ? "ayah" : "keduanya";
}
export function householdMode(h: Household): Parents {
  return h.parents.length === 1 ? h.parents[0].role : "keduanya";
}
export function memberDefaults(h: Household) {
  const values: Record<string, string> = { alamatLengkap: h.address, tglAnniversary: h.anniversary };
  for (const p of h.parents) {
    const side = p.role === "ayah" ? "Ayah" : "Ibu";
    values["nama" + side] = p.name;
    values["email" + side] = p.email;
    values["wa" + side] = p.phone;
    values["tglLahir" + side] = p.birthday;
  }
  return values;
}

export const memberChoice = "Iya, saya mendaftar untuk anak yang lain";
export const publicChoice = "Tidak, saya baru mendaftar";

// Apply the same field selection to currently published forms, fallback forms and server validation.
export function familyForm(def: FormDef, mode: Parents, member = false): FormDef {
  const skip = new Set<string>();
  if (mode !== "keduanya") {
    const side = mode === "ayah" ? "Ibu" : "Ayah", spouse = mode === "ayah" ? "Wife" : "Husband";
    for (const key of ["nama", "wa", "email", "tglLahir"]) skip.add(key + side);
    for (const key of ["fullName", "hp"]) skip.add(key + spouse);
    skip.add(spouse.toLowerCase() + "AddressWorkDailyActivities");
    skip.add("marriageDate");
    skip.add("tglAnniversary");
  }
  return { ...def, intro: def.intro?.replace("anak usia 5 tahun ke bawah", "anak yang belum berusia 5 tahun"),
    sections: def.sections.map(s => ({ ...s, fields: s.fields.filter(f => !skip.has(f.name)).map(f => {
      if (f.name === "isMember") return { ...f, options: [member ? memberChoice : publicChoice] };
      if (f.name === "fillFormIs" && mode !== "keduanya") return { ...f, options: [mode === "ayah" ? "Suami" : "Istri"] };
      return f;
    }) })).filter(s => s.fields.length) };
}

// A personal questionnaire belongs to the invited parent, not to the editor of the joint application.
export async function individualRecipient(reader: Reader, user: CurrentUser | null, familyId: string, role: string | null) {
  const household = await memberHousehold(reader, user);
  const expected = role === "suami" ? "ayah" : role === "istri" ? "ibu" : null;
  return household?.id === familyId && household.parents.some(p => p.id === user?.profileId && p.role === expected);
}

// A versioned public submission keeps the original setting UUID even when its display label changes.
// This expression is correlated to the registration_sk alias "r".
export const submittedPeriod = sql`(
  SELECT answer.value #>> '{}' FROM form_response response
  JOIN form_answer answer ON answer.response_id=response.id AND answer.key='periode'
  WHERE response.subject_id=r.id AND response.subject_type='registration_sk'
    AND response.form_code='pendaftaran' AND jsonb_typeof(answer.value)='string'
    AND answer.value #>> '{}' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
  ORDER BY response.created_at DESC LIMIT 1
)`;

export async function previousApplication(reader: Reader, familyId: string, period: {id: string | null; label: string}, skip?: string) {
  // Serialize reconciliation of a legacy registration with a new application for the same household.
  await reader.execute(sql`SELECT id FROM family WHERE id=${familyId} FOR UPDATE`);
  const [found] = await reader.execute(sql`
    WITH applications AS (
      SELECT coalesce(v.period_id::text, ${submittedPeriod}) AS period, r.periode AS label
      FROM registration_sk r LEFT JOIN visi_misi v ON v.id=r.visi_misi_id
      LEFT JOIN daftar_ulang d ON d.registration_sk_id=r.id
      WHERE (v.family_id=${familyId} OR (d.family_id=${familyId} AND d.status='aktif'))
        AND r.id IS DISTINCT FROM ${skip ?? null}::uuid
    )
    SELECT 1 FROM applications WHERE CASE WHEN period IS NOT NULL AND ${period.id}::text IS NOT NULL
      THEN period=${period.id} ELSE label=${period.label} END
    UNION ALL SELECT 1 FROM visi_misi v WHERE v.family_id=${familyId} AND v.period_id::text=${period.id}
      AND (v.registration_sk_id IS NULL OR v.registration_sk_id IS DISTINCT FROM ${skip ?? null}::uuid)
    LIMIT 1`);
  return !!found;
}
