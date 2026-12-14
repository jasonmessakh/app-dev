import { listReconciliationGroups, previewCompanions, ReconciliationError } from "@/group-management/companions";
import { requireRole } from "@/lib/auth";
import { btnCls, btnGhost, Card, inputCls, PageTitle, Table, Td } from "../../../ui";
import { confirmCompanions } from "./actions";

const route = "/admin/group/tipe/rekonsiliasi";

export default async function Reconciliation({searchParams}: {searchParams: Promise<{groupId?: string; result?: string}>}) {
  const actor = await requireRole(["admin"], route);
  const {groupId, result} = await searchParams;
  const groups = await listReconciliationGroups(actor);
  let preview: Awaited<ReturnType<typeof previewCompanions>> | undefined;
  let error = "";
  if (groupId) {
    try { preview = await previewCompanions(actor, groupId); }
    catch (cause) {
      if (!(cause instanceof ReconciliationError)) throw cause;
      error = cause.message;
    }
  }
  return <div className="space-y-4">
    <PageTitle title="Rekonsiliasi pendamping keluarga lama" home="/admin/group/tipe" homeLabel="Tipe grup" />
    <Card title="Pilih grup">
      <form className="grid max-w-xl gap-3">
        <label className="grid gap-1">Grup dengan absensi keluarga<select className={inputCls} name="groupId" required defaultValue={groupId || ""}>
          <option value="">Pilih grup</option>
          {groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
        </select></label>
        <button className={btnGhost + " justify-self-start"}>Lihat pratinjau</button>
      </form>
    </Card>
    {result === "saved" && <p role="status">Pendamping yang dikonfirmasi sudah tersimpan. Pratinjau berikut menampilkan status terbaru.</p>}
    {result === "review" && <p role="alert">Data berubah. Tinjau kembali daftar sebelum mengonfirmasi.</p>}
    {result === "confirm" && <p role="alert">Centang konfirmasi setelah memeriksa daftar.</p>}
    {error && <p role="alert">{error}</p>}
    {preview && <Card title={preview.group.name}>
      <p className="mb-3 text-sm">{preview.pending.length} penugasan pendamping akan ditambahkan. Satu orang tua dapat mendampingi beberapa anak dalam grup ini.</p>
      <Table head={["Anak", "Orang tua", "Hasil pemeriksaan"]}>
        {preview.rows.map(row => <tr key={row.childId + (row.parentId ?? "")}>
          <Td>{row.childName}</Td><Td>{row.familyRole && (row.familyRole === "ayah" ? "Ayah · " : "Ibu · ")}{row.parentName || "Belum terverifikasi"}</Td>
          <Td>{row.decision}</Td></tr>)}
        {!preview.rows.length && <tr><Td colSpan={3}>Belum ada anak aktif yang dapat diperiksa pada grup ini.</Td></tr>}
      </Table>
      {preview.pending.length > 0 && <form action={confirmCompanions} className="mt-4 grid gap-3">
        <input type="hidden" name="groupId" value={preview.group.id} />
        <input type="hidden" name="fingerprint" value={preview.fingerprint} />
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="confirm" required className="mt-1" />
          Saya telah memeriksa daftar dan menyetujui penambahan {preview.pending.length} penugasan untuk grup ini.</label>
        <button className={btnCls + " justify-self-start"}>Terapkan pendamping terverifikasi</button>
      </form>}
    </Card>}
  </div>;
}
