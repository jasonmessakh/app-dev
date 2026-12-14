import { registrationCsvCell } from "../../../lib/sk-csv";
import { desc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { registrationSK, registrationSKChildren, registrationSKParents, registrationSKReference, setting, visiMisi } from "../../../db/schema";
import { interviewSchedule } from "../../../db/schema-auth";
import { requireRole } from "../../../lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await requireRole(["karyawan"], "/admin/pendaftaran");

  const status = new URL(request.url).searchParams.get("pendaftaran");
  if (status !== null && !["semua", "diajukan", "diterima", "ditolak", "ditunda", "tidak_lanjut"].includes(status)) {
    return new Response("Status pendaftaran tidak valid.", { status: 400 });
  }

  const [vms, regs, kids, parents, refs, ivs, sets] = await Promise.all([
    db.select().from(visiMisi).orderBy(desc(visiMisi.createdAt)),
    db.select().from(registrationSK).where(status && status !== "semua" ? eq(registrationSK.status, status) : undefined).orderBy(desc(registrationSK.createdAt)),
    db.select().from(registrationSKChildren),
    db.select().from(registrationSKParents),
    db.select().from(registrationSKReference),
    db.select().from(interviewSchedule).orderBy(desc(interviewSchedule.scheduledAt)),
    db.select({ id: setting.id, label: setting.label }).from(setting),
  ]);
  const label = new Map(sets.map((s) => [s.id, s.label]));
  const lbl = (v?: string | null) => (v ? label.get(v) ?? v : "");
  const vmById = new Map(vms.map((v) => [v.id, v]));
  const usedVm = new Set<string>();

  type Reg = (typeof regs)[number]; type VM = (typeof vms)[number];
  const pairs: { vm?: VM; reg?: Reg }[] = regs.map((reg) => {
    const vm = reg.visiMisiID ? vmById.get(reg.visiMisiID) : vms.find((v) => v.registrationSKID === reg.id);
    if (vm) usedVm.add(vm.id);
    return { vm, reg };
  });
  for (const vm of vms) if (status === null && !usedVm.has(vm.id)) pairs.push({ vm });

  const head = [
    "Tgl Visi Misi", "Status Visi Misi", "Nama Ayah", "WA Ayah", "Email Ayah", "Tgl Lahir Ayah", "Nama Ibu", "WA Ibu", "Email Ibu", "Tgl Lahir Ibu",
    "Tgl Anniversary", "Alamat", "SK Dipilih", "Jadwal Visi Misi", "Nama Anak", "Tgl Lahir Anak", "Kelas Anak", "Sekolah Anak",
    "Kakak 1", "Tgl Lahir Kakak 1", "Kakak 2", "Tgl Lahir Kakak 2", "Riwayat Visi Misi/BPE", "Alasan", "Pertanyaan", "Anggota Jemaat", "Beribadah Di",
    "Tgl Pendaftaran", "Status Pendaftaran", "Suami", "HP Suami", "Istri", "HP Istri", "Tgl Menikah", "SK (Pendaftaran)", "Periode", "Pembayaran",
    "Anak Terdaftar", "Form Suami", "Form Istri", "Referensi (terisi/total)", "Nama Referensi", "Wawancara Terakhir", "Status Wawancara", "Rekomendasi",
  ];
  const rows = pairs.map(({ vm, reg }) => {
    const rid = reg?.id;
    const k = rid ? kids.filter((x) => x.registrationSKID === rid) : [];
    const p = rid ? parents.filter((x) => x.registrationSKID === rid) : [];
    const r = rid ? refs.filter((x) => x.registrationSKID === rid) : [];
    const iv = rid ? ivs.find((x) => x.registrationSKID === rid) : undefined;
    const fill = (role: string) => { const x = p.find((y) => y.parentsRole === role); return x ? (x.isFill ? "Sudah" : "Belum") : ""; };
    return [
      vm?.createdAt, vm?.status, vm?.namaAyah, vm?.waAyah, vm?.emailAyah, vm?.tglLahirAyah, vm?.namaIbu, vm?.waIbu, vm?.emailIbu, vm?.tglLahirIbu,
      vm?.tglAnniversary, vm?.alamatLengkap ?? reg?.address, lbl(vm?.pilihSKID), lbl(vm?.jadwalVisiMisiID), vm?.namaAnak, vm?.tglLahirAnak, vm?.kelasAnak, vm?.sekolahAnak,
      vm?.namaKakak1, vm?.tglLahirKakak1, vm?.namaKakak2, vm?.tglLahirKakak2, vm?.riwayatVisiMisiBPE, vm?.alasan, vm?.pertanyaan, vm?.anggotaJemaat, vm?.beribadahDi,
      reg?.createdAt, reg?.status, reg?.fullNameHusband, reg?.hpHusband, reg?.fullNameWife, reg?.hpWife, reg?.marriageDate, lbl(reg?.pilihSK), reg?.periode, reg?.payment,
      k.map((c) => `${c.fullNameChild ?? ""}${c.isRegister ? " (didaftarkan)" : ""}`).join(" | "), fill("suami"), fill("istri"),
      r.length ? `${r.filter((x) => x.isFill).length}/${r.length}` : "", r.map((x) => x.fullNameReference ?? "").join(" | "),
      iv?.scheduledAt, iv?.status, iv?.recommendation,
    ].map(registrationCsvCell).join(",");
  });

  const csv = "\uFEFF" + [head.map(registrationCsvCell).join(","), ...rows].join("\r\n");
  const tgl = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="rekap-calon-sk-${status ? status + "-" : ""}${tgl}.csv"`, "Cache-Control": "no-store" },
  });
}
