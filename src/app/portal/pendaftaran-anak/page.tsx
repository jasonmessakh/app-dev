import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RegistrationForm } from "@/app/(user)/pendaftaran/registration-form";
import { submitVisiMisi } from "@/app/(user)/visi-misi/actions";
import { ReRegistrationForm } from "@/app/(user)/daftar-ulang/[token]/registration-form";
import { IndividualForm } from "@/app/(user)/isi/[token]/individual-form";
import { FormRenderer } from "@/components/form-renderer";
import { MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { db } from "@/db";
import { registrationSKParents, setting } from "@/db/schema";
import { daftarUlang } from "@/db/schema-admin";
import { loadForm } from "@/lib/forms-db";
import { ageNote, familyForm, householdMode, memberDefaults, memberHousehold, registrationHome, uuidSK } from "@/lib/sk-household";
import { familyProgress, progressStage } from "@/lib/sk-progress";

export const metadata = { title: "Pendaftaran Anak · Yayasan Eunike" };
type Query = { mulai?: string; daftar?: string; ulang?: string; individu?: string };

export default async function Page({ searchParams }: {searchParams: Promise<Query>}) {
  const { mulai, daftar, ulang, individu } = await searchParams;
  const next = individu && uuidSK.test(individu) ? registrationHome + "?individu=" + individu : registrationHome;
  const user = await requireMobileUser(next);
  const household = await memberHousehold(db, user);
  const back = <Link className="inline-block py-2 text-sm font-bold text-brand" href={registrationHome}>← Pendaftaran Anak</Link>;
  const home = <Link className="inline-block py-2 text-sm font-bold text-brand" href="/portal">← Beranda</Link>;
  if (!household) return <MobileShell>{home}<h1 className="text-2xl">Pendaftaran Anak</h1>
    <p className="card mt-4">Fitur ini tersedia untuk ayah atau ibu yang terhubung ke satu keluarga. Hubungi admin untuk memeriksa data keluarga Anda.</p>
  </MobileShell>;
  const [rows, periods] = await Promise.all([
    familyProgress(household),
    db.select({id: setting.id, label: setting.label}).from(setting)
      .where(and(eq(setting.category, "periode_sk"), eq(setting.isActive, true))).orderBy(asc(setting.sorting), asc(setting.label)),
  ]);
  const available = periods.filter(p => !rows.some(r => r.period === p.id || (!r.period && r.label === p.label)));
  const mine = rows.filter(r => r.owner === user.profileId);
  if (individu) {
    if (!uuidSK.test(individu)) notFound();
    const [parent] = await db.select({ token: registrationSKParents.token }).from(registrationSKParents)
      .where(eq(registrationSKParents.id, individu));
    if (!parent) notFound();
    return <MobileShell>{back}<IndividualForm token={parent.token} portal /></MobileShell>;
  }
  if (daftar && mine.some(r => r.vm === daftar && !r.registration)) {
    return <MobileShell>{back}<RegistrationForm q={{ vm: daftar }} portal /></MobileShell>;
  }
  if (ulang && mine.some(r => r.registration === ulang && r.status === "diterima" && r.du && r.du !== "aktif")) {
    const [du] = await db.select({ token: daftarUlang.token }).from(daftarUlang).where(eq(daftarUlang.registrationSKID, ulang));
    if (!du) notFound();
    return <MobileShell>{back}<ReRegistrationForm token={du.token} portal /></MobileShell>;
  }
  const chosen = available.find(p => p.id === mulai);
  if (chosen) {
    const def = familyForm((await loadForm("visi-misi")).def, householdMode(household), true);
    return <MobileShell>{back}<div className="space-y-5">
      <div><p className="text-sm text-muted">{chosen.label}</p><h1 className="text-2xl">{def.title}</h1>
        <p className="mt-2 text-sm">{ageNote} Tuliskan anak pertama di sini. Anda bisa memilih beberapa anak di formulir pendaftaran berikutnya.</p></div>
      <FormRenderer key={chosen.id} def={def} action={submitVisiMisi} defaults={memberDefaults(household)}
        hidden={{ periodMember: chosen.id }} locked={["namaAyah", "namaIbu"]} />
    </div></MobileShell>;
  }
  return <MobileShell><div className="space-y-5 [overflow-wrap:anywhere]">
    {home}
    <header className="rounded-3xl bg-brand p-5 text-white">
      <p className="text-sm text-peach">{household.name || "Keluarga Anda"}</p>
      <h1 className="text-3xl">Pendaftaran Anak</h1>
      <p className="mt-2 text-sm">Satu pengajuan per keluarga untuk setiap periode SK. Pilih semua anak yang ingin didaftarkan dalam formulir yang sama.</p>
    </header>
    {(mulai || daftar || ulang) && <p role="status" className="card">Formulir ini tidak tersedia. Periksa status terbaru di bawah.</p>}
    {rows.length > 0 && <section className="space-y-3">
      <h2 className="text-xl">Proses dan riwayat</h2>
      {rows.map(r => {
        const owner = r.owner === user.profileId;
        const stage = progressStage(r);
        return <article key={r.registration ?? r.vm} className="card space-y-3">
          <h3 className="text-lg text-brand">{r.label}</h3>
          {r.children.length ? <ul className="space-y-2">{r.children.map((name, index) =>
            <li key={index} className="rounded-2xl bg-lavender p-3"><b>{name}</b><div className="text-sm">{stage}</div></li>)}</ul>
            : <p>{stage}</p>}
          {r.applicant && <p className="text-sm text-muted">Diajukan oleh {owner ? "Anda" : r.applicant}.{!owner && " Anda dapat melihat prosesnya. Hanya pengaju yang bisa melanjutkan pendaftaran."}</p>}
          {owner && !r.registration && <Link href={registrationHome + "?daftar=" + r.vm} className="btn w-full">Lanjutkan pendaftaran</Link>}
          {owner && r.status === "diterima" && r.du && r.du !== "aktif" &&
            <Link href={registrationHome + "?ulang=" + r.registration} className="btn w-full">{r.du === "terisi" ? "Periksa daftar ulang" : "Isi daftar ulang"}</Link>}
        </article>;
      })}
    </section>}
    {available.length > 0 && <section className="card space-y-3">
      <h2 className="text-xl">Daftarkan anak</h2>
      <p className="text-sm">{ageNote} Orang tua yang mengirim Visi Misi akan melanjutkan pengajuan. Pasangan dapat mengikuti proses di sini.</p>
      {available.map(p => <Link key={p.id} className="btn w-full text-center" href={registrationHome + "?mulai=" + p.id}>Mulai Visi Misi · {p.label}</Link>)}
    </section>}
    {!periods.length && <p className="card text-sm">Belum ada periode pendaftaran yang dibuka.</p>}
  </div></MobileShell>;
}
