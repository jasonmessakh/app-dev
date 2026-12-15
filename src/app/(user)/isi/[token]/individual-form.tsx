import { getCurrentUser } from "@/lib/auth";
import { applicationOwner, individualRecipient, uuidSK } from "@/lib/sk-household";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { FormRenderer } from "../../../../components/form-renderer";
import { db } from "../../../../db";
import { registrationSK, registrationSKParents, registrationSKReference, visiMisi } from "../../../../db/schema";
import { loadForm } from "../../../../lib/forms-db";
import { submitIsian } from "./actions";

export async function IndividualForm({ token, portal = false }: {token: string; portal?: boolean}) {
  if (!uuidSK.test(token)) notFound();

  const [p] = await db.select().from(registrationSKParents).where(eq(registrationSKParents.token, token));
  const [r] = p ? [] : await db.select().from(registrationSKReference).where(eq(registrationSKReference.token, token));
  const row = p ?? r;
  if (!row?.registrationSKID) notFound();
  const link = p && await applicationOwner(db, row.registrationSKID);
  if (Boolean(link) !== portal || (link && !await individualRecipient(db, await getCurrentUser(), link.familyId, p.parentsRole))) notFound();

  if (row.isFill) return (
    <div className="card text-center"><h1 className="text-xl font-bold">Form sudah diisi</h1>
      <p className="mt-2 text-muted">Terima kasih, jawaban Anda sudah kami terima.</p></div>);

  const [reg] = await db.select().from(registrationSK).where(eq(registrationSK.id, row.registrationSKID!));
  const { def } = await loadForm(p ? "individu" : "referensi");
  const sapaan = p
    ? `Anda mengisi sebagai ${p.parentsRole === "suami" ? "Suami" : "Istri"}: ${p.fullNameParents}`
    : `Rekomendasi untuk pasangan ${reg?.fullNameHusband ?? "-"} & ${reg?.fullNameWife ?? "-"}`;
  // Isi otomatis dari data yang sudah diisi calon SK (pendaftaran, lalu Visi Misi sebagai cadangan)
  const [vm] = reg?.visiMisiID ? await db.select().from(visiMisi).where(eq(visiMisi.id, reg.visiMisiID)) : [];
  const suami = p?.parentsRole === "suami";
  const pre: Record<string, string | null | undefined> = p ? {
    email: p.emailParents || (suami ? vm?.emailAyah : vm?.emailIbu),
    birthday: p.birthdayParents || (suami ? vm?.tglLahirAyah : vm?.tglLahirIbu),
  } : { namaAnda: r?.fullNameReference };
  const defaults = Object.fromEntries(Object.entries(pre).filter(([, v]) => v)) as Record<string, string>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">{def.title}</h1><p className="mt-2 text-muted">{def.intro}</p>
        <p className="mt-3 rounded-2xl bg-pink p-3 text-sm font-semibold">{sapaan}</p>
        {Object.keys(defaults).length > 0 && <p className="mt-2 text-sm text-muted">Sebagian data sudah kami isikan dari pendaftaran. Silakan periksa saja.</p>}</div>
      <FormRenderer def={def} action={submitIsian} hidden={{ token }} defaults={defaults} draftKey={portal ? undefined : `draft-isi-${token}`} />
    </div>
  );
}
