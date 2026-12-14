import QRCode from "qrcode";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { QrMeetingError, readQrMeeting } from "@/member-attendance/qr-meetings";
import { Card, detailLinkCls, PageTitle, Table, Td } from "../../../ui";

export default async function QrDetail({params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  const user = await requireRole(["admin"],"/admin/pertemuan/qr/"+id);
  let data;
  try { data = await readQrMeeting(user.id,id); }
  catch(error) { if (error instanceof QrMeetingError) notFound(); throw error; }
  if (!data) notFound();
  const {meeting, groups, skipped, payload} = data;
  const image = payload ? await QRCode.toDataURL(payload,{width:420,margin:4,errorCorrectionLevel:"M"}) : null;
  return <div className="space-y-4">
    <PageTitle title={meeting.title} home="/admin/pertemuan/qr" homeLabel="Pertemuan QR" />
    <Card title="Kode absensi">
      <p>{meeting.date} · {meeting.opens}–{meeting.closes} WIB · {meeting.counted ? "Dihitung dalam semester" : "Kegiatan tambahan"}</p>
      {image ? <div className="mt-4"><img src={image} alt="Kode QR kehadiran untuk pertemuan ini" width={420} height={420} className="h-auto max-w-full"/>
        <a href={image} download={`qr-pertemuan-${meeting.date}-${meeting.id}.png`} className={detailLinkCls}>Unduh QR (PNG)</a>
        <p className="mt-2 text-sm">Peserta masuk ke portal dengan akun sendiri dan membuka Scan QR selama waktu absensi.</p></div>
        : <p className="mt-2 font-medium">Pertemuan dibatalkan.</p>}
    </Card>
    <Card title="Grup peserta"><Table head={["Grup","Peserta tersimpan","Hadir"]}>
      {groups.map(g => <tr key={g.id}><Td>{g.name}</Td><Td>{g.total}</Td><Td>{g.present}</Td></tr>)}
    </Table>
    {skipped.length>0 && <p className="mt-3 text-sm">{skipped.length} grup tidak memiliki peserta saat sesi dibuka. {skipped.map(g => g.name).join(", ")}.</p>}
    </Card>
    {!meeting.cancelled && <Link href={"/admin/pertemuan?jenis=meeting&id="+id+"#dampak"} className={detailLinkCls}>Tinjau pembatalan</Link>}
  </div>;
}
