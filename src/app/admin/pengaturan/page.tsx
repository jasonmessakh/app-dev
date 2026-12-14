import { SortMenu } from "@/components/admin-sort";
import { sortRows } from "@/lib/admin-sort";
import { randomUUID } from "node:crypto";
import { requireRole } from "@/lib/auth";
import { listAllReasons, loadWaTemplates, type AbsenceReason } from "@/lib/sk-module-settings";
import { waActions, type WaAction } from "@/lib/wa-template";
import { btnCls, Card, inputCls, PageTitle } from "../ui";
import { saveReason } from "./actions";
import { TemplateEditor } from "./template-editor";

const feedback: Record<string, string> = {
  alasan: "Pilihan alasan disimpan.",
  template: "Template WhatsApp disimpan.",
  duplikat: "Nama alasan tersebut sudah digunakan.",
  berubah: "Data sudah berubah. Periksa nilai terbaru sebelum menyimpan kembali.",
  isian: "Isi nama alasan dan urutan 0 sampai 99999.",
  "template-invalid": "Periksa isian dinamis dan pastikan pesan memuat {{tautan}}.",
};

function ReasonForm({ reason, create }: { reason: AbsenceReason; create?: boolean }) {
  return <form action={saveReason} className="flex flex-wrap items-end gap-3 border-b border-gray-100 py-3">
    <input type="hidden" name="id" value={reason.id} />
    {create ? <input type="hidden" name="new" value="1" /> : <>
      <input type="hidden" name="oldLabel" value={reason.label} />
      <input type="hidden" name="oldOrder" value={reason.urutan} />
      <input type="hidden" name="oldActive" value={String(reason.aktif)} />
    </>}
    <label className="min-w-36 flex-1 text-sm">{create ? "Nama alasan baru" : "Nama alasan"}
      <input className={inputCls} name="label" defaultValue={reason.label} required maxLength={80} />
    </label>
    <label className="w-24 text-sm">Urutan
      <input className={inputCls} name="urutan" type="number" min="0" max="99999" step="1" defaultValue={reason.urutan} required />
    </label>
    <label className="flex items-center gap-2 py-2 text-sm">
      <input type="checkbox" name="aktif" defaultChecked={reason.aktif} />Aktif
    </label>
    <button className={btnCls}>{create ? "Tambah alasan" : "Simpan"}</button>
  </form>;
}

export default async function Settings({ searchParams }: { searchParams: Promise<{ hasil?: string }> }) {
  await requireRole(["admin"], "/admin/pengaturan");
  const [reasons, templates, query] = await Promise.all([listAllReasons(), loadWaTemplates(), searchParams]);
  const nextOrder = Math.min(99999, (reasons.at(-1)?.urutan ?? 0) + 1);
  const outcome = query.hasil && Object.hasOwn(feedback, query.hasil) ? feedback[query.hasil] : "";
  return <>
    <PageTitle title="Pengaturan aplikasi" home="/admin/home" homeLabel="Pilih modul" />
    {outcome && <p role="status" className="mb-4 rounded-lg bg-gray-100 p-3 text-sm">{outcome}</p>}
    <div className="space-y-5">
      <Card title="Absensi SK · Alasan tidak hadir">
        <p className="text-sm text-gray-600">Pengurus melihat alasan aktif sesuai urutan. Riwayat peserta menyimpan nama alasan saat dicatat.</p>
        <SortMenu query={query} fields={[["nama", "Nama alasan"], ["urutan", "Urutan"], ["aktif", "Aktif"]]} scope="alasan" />
        {sortRows(reasons, query, { nama: r => r.label, urutan: r => r.urutan, aktif: r => r.aktif }, "alasan").map(reason => <ReasonForm key={reason.id + reason.label + reason.urutan + reason.aktif} reason={reason} />)}
        <ReasonForm create reason={{ id: randomUUID(), label: "", urutan: nextOrder, aktif: true }} />
      </Card>
      <Card title="Pendaftaran SK · Pesan WhatsApp">
        <SortMenu query={query} fields={[["nama", "Nama template"]]} scope="template" />
        <div className="space-y-2">{sortRows((Object.keys(waActions) as WaAction[]), query, { nama: r => waActions[r].label }, "template").map(key =>
          <TemplateEditor key={key + templates[key]} actionKey={key} original={templates[key]} />)}</div>
      </Card>
    </div>
  </>;
}
