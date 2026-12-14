import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { visiMisi } from "../../../db/schema";
import { FormRenderer } from "../../../components/form-renderer";
import { loadForm } from "../../../lib/forms-db";
import { submitPendaftaran } from "./actions";

export const dynamic = "force-dynamic";

// Mendukung link lama: ?fullNameSuami=&nomorHpSuami=&fullNameIstri=&noHpIstri=&tanggalPernikahan=&alamat=  (+ ?vm=<id visi misi>)
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const { def } = await loadForm("pendaftaran");
  const vmId = q.vm && /^[0-9a-f-]{36}$/i.test(q.vm) ? q.vm : undefined;
  const [vm] = vmId ? await db.select().from(visiMisi).where(eq(visiMisi.id, vmId)) : [];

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
    ...dariVM,
  }).filter(([, v]) => v)) as Record<string, string>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">{def.title}</h1><p className="mt-2 text-muted">{def.intro}</p></div>
      {vm && <p className="card text-sm">Halo Bapak {vm.namaAyah} &amp; Ibu {vm.namaIbu}! Data dari form Visi Misi sudah kami isikan. Silakan periksa dan lengkapi sisanya.</p>}
      <FormRenderer def={def} action={submitPendaftaran} defaults={defaults} hidden={vmId ? { vm: vmId } : {}} draftKey={`draft-pendaftaran-${vmId ?? "umum"}`} />
    </div>
  );
}
