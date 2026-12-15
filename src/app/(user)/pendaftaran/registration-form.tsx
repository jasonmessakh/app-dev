import { opts } from "@/forms/types";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ageNote, familyForm, memberChoice, ownsApplication, registrationMode, publicChoice, uuidSK } from "@/lib/sk-household";
import { ParentChoices } from "@/components/sk-parent-choices";
import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { visiMisi } from "../../../db/schema";
import { FormRenderer } from "../../../components/form-renderer";
import { loadForm } from "../../../lib/forms-db";
import { submitPendaftaran } from "./actions";

// Mendukung link lama: ?fullNameSuami=&nomorHpSuami=&fullNameIstri=&noHpIstri=&tanggalPernikahan=&alamat=  (+ ?vm=<id visi misi>)
export async function RegistrationForm({ q, portal = false }: { q: Record<string, string | undefined>; portal?: boolean }) {
  const vmId = q.vm && uuidSK.test(q.vm) ? q.vm : undefined;
  const [vm] = vmId ? await db.select().from(visiMisi).where(eq(visiMisi.id, vmId)) : [];

  if ((q.vm && !vm) || Boolean(vm?.familyId) !== portal) notFound();
  if (vm?.familyId && !await ownsApplication(db, await getCurrentUser(), { familyId: vm.familyId, owner: vm.ownerProfileId! })) notFound();
  if (vm?.registrationSKID) return <p role="status" className="card">Pendaftaran ini sudah dikirim.</p>;
  const mode = registrationMode(vm, q.orang);
  const def = familyForm((await loadForm("pendaftaran")).def, mode, portal);
  if (vm?.periodId) {
    const field = def.sections.flatMap(s => s.fields).find(f => f.name === "periode");
    if (field) field.options = opts(field).filter(o => o.value === vm.periodId);
    if (!field?.options?.length) return <p className="card">Periode ini sudah ditutup. Hubungi admin untuk melanjutkan.</p>;
  }

  // Data dari Visi Misi (database) diprioritaskan; parameter URL lama sebagai cadangan.
  const anakVM = vm ? [
    { n: vm.namaAnak, t: vm.tglLahirAnak, d: "Ya" },
    { n: vm.namaKakak1, t: vm.tglLahirKakak1, d: "Tidak" },
    { n: vm.namaKakak2, t: vm.tglLahirKakak2, d: "Tidak" },
  ].filter((a) => a.n) : [];
  const dariVM: Record<string, string | null | undefined> = vm ? {
    fullNameHusband: vm.namaAyah, hpHusband: vm.waAyah, fullNameWife: vm.namaIbu, hpWife: vm.waIbu,
    marriageDate: vm.tglAnniversary, address: vm.alamatLengkap,
    pilihSK: vm.pilihSKID, visiMisi: vm.jadwalVisiMisiID,
    ...Object.fromEntries(anakVM.flatMap((a, i) => [[`anak${i + 1}Nama`, a.n], [`anak${i + 1}Lahir`, a.t], [`anak${i + 1}Daftar`, a.d]])),
  } : {};
  const defaults = Object.fromEntries(Object.entries({
    fullNameHusband: q.fullNameSuami, hpHusband: q.nomorHpSuami, fullNameWife: q.fullNameIstri,
    hpWife: q.noHpIstri, marriageDate: q.tanggalPernikahan, address: q.alamat,
    isMember: portal ? memberChoice : publicChoice, periode: vm?.periodId,
    ...dariVM,
  }).filter(([, v]) => v)) as Record<string, string>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">{def.title}</h1><p className="mt-2 text-muted">{def.intro}</p></div>
      {vm ? <p className="card text-sm">Data dari Visi Misi sudah kami isikan. Periksa pilihan Ya atau Tidak untuk setiap anak. Pilih Ya untuk dua anak bila keduanya ikut mendaftar.</p>
        : <ParentChoices path="/pendaftaran" mode={mode} />}
      <p className="text-sm text-muted">{ageNote}</p>
      <FormRenderer key={vmId ?? mode} def={def} action={submitPendaftaran} defaults={defaults}
        locked={portal ? ["fullNameHusband", "fullNameWife"] : []}
        hidden={vmId ? { vm: vmId } : { orang: mode }} draftKey={portal ? undefined : `draft-pendaftaran-${vmId ?? mode}`} />
    </div>
  );
}
