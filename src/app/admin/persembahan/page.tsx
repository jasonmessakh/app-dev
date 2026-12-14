import { FieldLabel } from "../field-label";
import { sortRows } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { profile } from "../../../db/schema";
import { persembahan } from "../../../db/schema-admin";
import { geserPeriode, PERIODE_RE, periodeDari, rupiah } from "../../../lib/periode";
import { Badge, btnCls, btnGhost, Card, inputCls, PageTitle, Table, Td } from "../ui";
import { salinPeriodeSebelumnya, simpanPersembahan } from "./actions";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await requireRole(["karyawan"], "/admin/persembahan");
  const query = await searchParams;
  const { p } = query;
  const periode = p && PERIODE_RE.test(p) ? p : periodeDari();
  const rows = await db.select({ id: profile.id, nama: profile.fullName, lahir: profile.birthday, ps: persembahan })
    .from(profile)
    .leftJoin(persembahan, and(eq(persembahan.profileID, profile.id), eq(persembahan.periode, periode)))
    .where(eq(profile.isRoleChild, true)).orderBy(asc(profile.fullName));
  const total = rows.reduce((a, r) => a + (r.ps?.status === "aktif" ? r.ps.jumlahKomitmenPersembahan ?? 0 : 0), 0);
  const kosong = rows.filter((r) => r.ps?.jumlahKomitmenPersembahan == null).length;
  const sekarang = periodeDari();

  const ordered = sortRows(rows, query, {
    nama: r => r.nama,
    lahir: r => r.lahir,
    nominal: r => r.ps?.jumlahKomitmenPersembahan,
    status: r => r.ps ? r.ps.status ?? "aktif" : null,
  });

  return (
    <>
      <PageTitle title="Persembahan Anak" />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link href={`/admin/persembahan?p=${geserPeriode(periode, -1)}`} aria-label="Periode sebelumnya" className={btnGhost}>←</Link>
        <span className="text-xl font-semibold">{periode}</span>
        <Link href={`/admin/persembahan?p=${geserPeriode(periode, 1)}`} aria-label="Periode berikutnya" className={btnGhost}>→</Link>
        {periode !== sekarang && <Link href="/admin/persembahan" className="admin-text-action">Periode berjalan ({sekarang})</Link>}
        <form action={salinPeriodeSebelumnya} className="ml-auto">
          <input type="hidden" name="periode" value={periode} />
          <button className={btnGhost}>Salin dari {geserPeriode(periode, -1)}</button>
        </form>
      </div>
      <div className="mb-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card><p className="text-sm text-gray-500">Jumlah anak</p><p className="mt-1 text-2xl font-bold">{rows.length}</p></Card>
        <Card><p className="text-sm text-gray-500">Total komitmen aktif</p><p className="mt-1 text-2xl font-bold">{rupiah(total)}</p></Card>
        <Card><p className="text-sm text-gray-500">Belum ada nominal</p><p className="mt-1 text-2xl font-bold">{kosong}</p></Card>
      </div>
      <Card title={`Komitmen periode ${periode}`}>
        <Table sort={{ query, fields: ["nama", "lahir", "nominal", "status", null] }} head={["Nama anak", "Tgl lahir", "Nominal saat ini", "Status", "Ubah"]}>
          {ordered.map((r) => (
            <tr key={r.id}>
              <Td className="font-medium">{r.nama}</Td><Td>{r.lahir ?? "-"}</Td>
              <Td>{rupiah(r.ps?.jumlahKomitmenPersembahan)}</Td>
              <Td>{r.ps ? <Badge v={r.ps.status ?? "aktif"} /> : <span className="text-gray-600">-</span>}</Td>
              <Td>
                <form action={simpanPersembahan} className="flex items-end gap-2">
                  <input type="hidden" name="profileID" value={r.id} />
                  <input type="hidden" name="periode" value={periode} />
                  <FieldLabel label="Nominal (Rp)" className="w-36 shrink-0">
                    <input aria-label={`Nominal (Rp) untuk ${r.nama}`} name="jumlah" inputMode="numeric" defaultValue={r.ps?.jumlahKomitmenPersembahan ?? ""} className={inputCls} />
                  </FieldLabel>
                  <FieldLabel label="Status" className="w-32 shrink-0">
                    <select aria-label={`Status komitmen ${r.nama}`} name="status" defaultValue={r.ps?.status ?? "aktif"} className={inputCls}><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select>
                  </FieldLabel>
                  <button className={btnCls} aria-label={`Simpan komitmen ${r.nama}`}>Simpan</button>
                </form>
              </Td>
            </tr>))}
          {!rows.length && <tr><Td colSpan={5} className="text-gray-600">Belum ada anak aktif. Anak muncul di sini setelah daftar ulang diaktifkan.</Td></tr>}
        </Table>
      </Card>
    </>
  );
}
