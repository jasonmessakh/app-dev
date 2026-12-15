import { getCurrentUser } from "@/lib/auth";
import { applicationOwner, ownsApplication, registrationHome } from "@/lib/sk-household";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "../../../../db";
import { daftarUlang } from "../../../../db/schema-admin";
import { CHILD_FIELDS, MAX_ANAK, PERSON_FIELDS, prefillDU, type DUData } from "../../../../lib/daftar-ulang";
import { periodeDari } from "../../../../lib/periode";
import { listRegistrationGroups, readGroupIds, type GroupAudience } from "../../../../lib/sk-groups";
import { GroupForm, type DUField, type DUSection } from "./group-form";

export async function ReRegistrationForm({ token, portal = false }: {token: string; portal?: boolean}) {
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token)) notFound();
  const [du] = await db.select().from(daftarUlang).where(eq(daftarUlang.token, token));
  if (!du) notFound();
  const link = await applicationOwner(db, du.registrationSKID);
  if (Boolean(link) !== portal || (link && (link.status !== "diterima" || !await ownsApplication(db, await getCurrentUser(), link)))) notFound();
  if (du.status === "aktif") return <div className="card mt-6 text-center"><h1 className="text-xl font-bold">Daftar ulang sudah selesai</h1><p className="mt-2 text-muted">Terima kasih, data keluarga Anda sudah aktif.</p></div>;
  const [data, groups] = await Promise.all([du.data ?? prefillDU(du.registrationSKID), listRegistrationGroups()]);
  const d = data as Partial<DUData>;
  function savedSelection(value: unknown, audience: GroupAudience) {
    const ids = readGroupIds(value) ?? [];
    const visible = new Set(groups.filter(g => g.audience === audience).map(g => g.id));
    const groupIds = ids.filter(id => visible.has(id));
    return { groupIds, hasUnavailableGroups: groupIds.length < ids.length };
  }
  const familyFields: DUField[] = portal ? [] : [
    { name: "address", label: "Alamat rumah", type: "text", value: d.address ?? "" },
    ...(d.suami?.fullName && d.istri?.fullName ? [{ name: "marriageDate", label: "Tanggal menikah", type: "date", value: d.marriageDate ?? "" }] : []),
    { name: "gereja", label: "Gereja", type: "text", value: d.gereja ?? "" },
  ];
  const sections: DUSection[] = portal ? [] : ([["s", "Suami / Ayah", d.suami], ["i", "Istri / Ibu", d.istri]] as const).filter(([, , person]) => person?.fullName).map(([prefix, title, person]) => ({
    prefix, title, parent: true, ...savedSelection(person?.groupIds, "parent"),
    fields: PERSON_FIELDS.map(([key, label, type]) => ({ name: `${prefix}.${key}`, label, type, value: person?.[key] ?? "" })),
  }));
  const children = (d.anak ?? []).slice(0, MAX_ANAK);
  children.forEach((child, i) => sections.push({
    prefix: `a${i}`, title: children.length === 1 ? "Anak yang didaftarkan" : `Anak yang didaftarkan ${i + 1}`, parent: false,
    ...savedSelection(child.groupIds, "child"),
    fields: CHILD_FIELDS.map(([key, label, type]) => ({ name: `a${i}.${key}`, label, type, value: child[key] ?? "" })),
  }));
  return <GroupForm token={token} memberPath={portal ? registrationHome + "?ulang=" + du.registrationSKID : undefined} filledAt={du.filledAt?.toISOString() ?? ""} previouslyFilled={du.isFill}
    period={periodeDari()} familyFields={familyFields} sections={sections} groups={portal ? groups.filter(g => g.audience === "child") : groups} />;
}
