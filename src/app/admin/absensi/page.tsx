import { FieldLabel } from "../field-label";
import { sortRows } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { attendanceRecord, attendanceSession } from "../../../db/schema-admin";
import { fmtTgl } from "../../../lib/wa";
import { getOptions } from "../setting/options";
import { btnGhost, detailLinkCls, btnCls, Card, inputCls, PageTitle, Table, Td } from "../ui";
import { buatSesi } from "./actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ hasil?: string }> }) {
  const query = await searchParams;
  const { hasil } = query;
  await requireRole(["karyawan"], "/admin/absensi");
  const sesi = await db.select({ s: attendanceSession, hadir: sql<number>`count(*) filter (where ${attendanceRecord.hadir})`.mapWith(Number), total: count(attendanceRecord.id) })
    .from(attendanceSession).leftJoin(attendanceRecord, eq(attendanceRecord.sessionId, attendanceSession.id))
    .groupBy(attendanceSession.id).orderBy(desc(attendanceSession.startsAt));
  const sk = await getOptions();
  const ordered = sortRows(sesi, query, {
    waktu: r => r.s.startsAt,
    judul: r => r.s.title,
    sk: r => r.s.sk ?? "Semua",
    tempat: r => r.s.location,
    hadir: r => r.hadir,
  });

  return (
    <>
      <PageTitle title="Absensi Calon SK" />
      {hasil === "berubah" && <p role="alert" className="mb-4">Sesi atau daftar calon telah berubah. Buka kembali daftar hadir.</p>}
      <div className="mb-4 flex justify-end">
        <a href="/admin/absensi/export" className={btnGhost}>Ekspor CSV semua jadwal</a>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Sesi pertemuan" className="min-w-0 lg:col-span-2">
          <Table sort={{ query, fields: ["waktu", "judul", "sk", "tempat", "hadir", null] }} head={["Waktu", "Judul", "SK", "Tempat", "Hadir", ""]}>
            {ordered.map(({ s, hadir, total }) => (
              <tr key={s.id}><Td>{fmtTgl(s.startsAt)}</Td><Td className="font-medium">{s.title}</Td><Td>{s.sk ?? "Semua"}</Td><Td>{s.location}</Td>
                <Td>{hadir}/{total}</Td><Td><Link className={detailLinkCls} href={`/admin/absensi/${s.id}`} aria-label={`Isi absen ${s.title}`}>Isi absen</Link></Td></tr>))}
            {!sesi.length && <tr><Td colSpan={6} className="text-gray-600">Belum ada sesi.</Td></tr>}
          </Table>
        </Card>
        <Card title="Buat sesi baru">
          <form action={buatSesi} className="space-y-3">
            <FieldLabel label="Judul pertemuan">
              <input name="title" required placeholder="Mis. Pertemuan 1" className={inputCls} />
            </FieldLabel>
            <FieldLabel label="Tanggal dan waktu mulai">
              <input type="datetime-local" name="startsAt" required className={inputCls} />
            </FieldLabel>
            <FieldLabel label="Tempat">
              <input name="location" className={inputCls} />
            </FieldLabel>
            <FieldLabel label="SK">
              <select name="sk" className={inputCls}><option value="">Semua SK</option>{sk.map((o) => <option key={o}>{o}</option>)}</select>
            </FieldLabel>
            <FieldLabel label="Catatan">
              <textarea name="notes" rows={3} className={inputCls} />
            </FieldLabel>
            <button className={`${btnCls} w-full`}>Buat sesi</button>
          </form>
        </Card>
      </div>
    </>
  );
}
