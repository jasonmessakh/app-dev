import { randomUUID } from "node:crypto";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { wibDate } from "@/lib/member-attendance";
import { qrMeetingCatalog } from "@/member-attendance/qr-meetings";
import { Card, nameLinkCls, PageTitle, Table, Td } from "../../ui";
import { QrMeetingForm } from "./form";

const route = "/admin/pertemuan/qr";
export default async function QrMeetings() {
  const user = await requireRole(["admin"],route);
  const {types,groups,meetings} = await qrMeetingCatalog(user.id);
  return <div className="space-y-4">
    <PageTitle title="Pertemuan QR" home="/admin/pertemuan" homeLabel="Pertemuan"/>
    <Card title="Buat pertemuan"><QrMeetingForm types={types} groups={groups} requestId={randomUUID()} today={wibDate()} /></Card>
    <Card title="Daftar pertemuan QR"><Table head={["Pertemuan","Tanggal dan waktu WIB","Laporan"]}>
      {meetings.map(m => <tr key={m.id}><Td><Link className={nameLinkCls} href={route+"/"+m.id}>{m.title}</Link>{m.cancelled && <span> · Dibatalkan</span>}</Td>
        <Td>{m.date} · {m.opens}–{m.closes}</Td><Td>{m.counted ? "Dihitung" : "Kegiatan tambahan"}</Td></tr>)}
      {!meetings.length && <tr><Td colSpan={3}>Belum ada pertemuan QR.</Td></tr>}
    </Table></Card>
  </div>;
}
