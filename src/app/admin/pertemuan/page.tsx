import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { listAdminMeetings, MeetingAdminError, parseTarget, previewMeeting } from "@/member-attendance/meeting-admin";
import { btnCls, btnGhost, inputCls, Card, PageTitle, Table, Td } from "../ui";
import { CancelForm } from "./cancel-form";

const path = "/admin/pertemuan";
const kinds = { manual: "Absensi grup", bor: "BOR", qr: "QR" };
export const dynamic = "force-dynamic";

export default async function MeetingsPage({ searchParams }: {
  searchParams: Promise<{ page?: string; jenis?: string; id?: string; q?: string; tanggal?: string }>;
}) {
  const user = await requireRole(["admin"], path);
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  if ((params.q !== undefined && typeof params.q !== "string") || (params.tanggal !== undefined && typeof params.tanggal !== "string")) notFound();
  const filters = { q: params.q?.trim() ?? "", date: params.tanggal ?? "" };
  function listUrl(pageNumber: number, target?: {source: string; id: string}) {
    const query = new URLSearchParams();
    if (filters.q) query.set("q",filters.q);
    if (filters.date) query.set("tanggal",filters.date);
    if (pageNumber !== 1) query.set("page",String(pageNumber));
    if (target) { query.set("jenis",target.source); query.set("id",target.id); }
    return path + (query.size ? "?" + query.toString() : "") + (target ? "#dampak" : "");
  }
  const selected = params.jenis !== undefined || params.id !== undefined;
  const [list, detail] = await Promise.all([
    listAdminMeetings(user,page,filters),
    selected ? Promise.resolve().then(() => previewMeeting(user,parseTarget(params.jenis,params.id))) : null,
  ]).catch(error => {
    if (error instanceof MeetingAdminError) notFound();
    throw error;
  });
  return <div className="space-y-4">
    <PageTitle title="Pertemuan SK" home="/admin/home" homeLabel="Pilih modul" />
    <div className="flex flex-wrap gap-2">
      <Link className={btnGhost} href="/admin/pertemuan/qr">Kelola pertemuan QR</Link>
      <Link className={btnGhost} href="/admin/bor">Kelola kelas BOR</Link>
    </div>
    <Card title="Daftar pertemuan">
      <form action={path} method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-semibold">Judul pertemuan atau nama grup
          <input className={inputCls} type="search" name="q" defaultValue={filters.q} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Tanggal pertemuan (WIB)
          <input className={inputCls} type="date" name="tanggal" defaultValue={filters.date} />
        </label>
        <button type="submit" className={btnCls}>Cari pertemuan</button>
        {(filters.q || filters.date) && <Link className={btnGhost} href={path}>Hapus filter</Link>}
      </form>
      <Table head={["Tanggal WIB","Pertemuan","Jenis","Status","Tindakan"]}>
        {list.items.map(row => <tr key={row.source + row.id}>
          <Td>{row.date}</Td><Td>{row.title}</Td><Td>{kinds[row.kind]}</Td><Td>{row.cancelledAt ? "Dibatalkan" : "Aktif"}</Td>
          <Td><Link className="admin-text-action" href={listUrl(page,row)}>
            {row.cancelledAt ? "Lihat pembatalan" : "Tinjau pembatalan"}</Link></Td>
        </tr>)}
        {!list.items.length && <tr><Td colSpan={5}>{filters.q || filters.date ? "Tidak ada pertemuan yang cocok dengan filter." : "Belum ada pertemuan di halaman ini."}</Td></tr>}
      </Table>
      {(page > 1 || list.hasNext) && <nav aria-label="Halaman pertemuan" className="mt-3 flex gap-4">
        {page > 1 && <Link href={listUrl(page-1)} className="admin-text-action">Sebelumnya</Link>}
        {list.hasNext && <Link href={listUrl(page+1)} className="admin-text-action">Berikutnya</Link>}
      </nav>}
    </Card>
    {detail && <section id="dampak"><Card title={detail.meeting.title} action={<Link className="admin-text-action" href={listUrl(page)}>Tutup rincian</Link>}>
      <p>{kinds[detail.meeting.kind]} · {detail.meeting.date} · {detail.counts.groupCount} grup · {detail.counts.sessionCount} sesi</p>
      {!!detail.counts.groupNames.length && <p className="mt-1 text-sm">{detail.counts.groupNames.join(", ")}</p>}
      <dl className="my-3 grid gap-1 text-sm">
        <div><dt className="inline font-semibold">Peserta unik </dt><dd className="inline">{detail.counts.people} orang, {detail.counts.present} hadir</dd></div>
        <div><dt className="inline font-semibold">Daftar peserta seluruh grup </dt><dd className="inline">{detail.counts.records} baris, {detail.counts.recorded} sudah dicatat, {detail.counts.presentRecords} hadir</dd></div>
        <div><dt className="inline font-semibold">Pendamping lain </dt><dd className="inline">{detail.counts.guests} kunjungan</dd></div>
      </dl>
      {detail.meeting.cancelledAt ? <p role="status">Dibatalkan · {detail.meeting.cancelledAt.toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})} WIB · {detail.meeting.cancelledByName} · {detail.meeting.reason}</p> : <>
        <p className="text-sm">Pembatalan menutup pencatatan dan mengeluarkan seluruh sesi pertemuan ini dari laporan semester dan ekspor Excel. Riwayat kehadiran tetap dapat ditinjau.</p>
        <CancelForm key={detail.meeting.id + detail.stamp} target={{ source:detail.meeting.source,id:detail.meeting.id }} stamp={detail.stamp} />
      </>}
    </Card></section>}
  </div>;
}
