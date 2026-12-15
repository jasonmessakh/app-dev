import { readSort, type SortQuery } from "@/lib/admin-sort";
import { alias } from "drizzle-orm/pg-core";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { asc, desc, eq, getTableColumns, sql } from "drizzle-orm";
import { db } from "../../../db";
import { setting, visiMisi } from "../../../db/schema";
import { detailLinkCls, Badge, Card, PageTitle, Table, Td } from "../ui";
import { loadWaTemplates } from "@/lib/sk-module-settings";
import { renderTemplate } from "@/lib/wa-template";
import { appUrl, waLink } from "../../../lib/wa";

export default async function Page({ searchParams }: { searchParams: Promise<SortQuery> }) {
  await requireRole(["karyawan"], "/admin/visi-misi");
  const query = await searchParams;
  const sort = readSort(query);
  const sk = alias(setting, "sk_choice");
  const jadwal = alias(setting, "jadwal_choice");
  const fields = {
    pasangan: sql`lower(concat_ws(' ', ${visiMisi.namaAyah}, ${visiMisi.namaIbu}))`,
    anak: visiMisi.namaAnak, sk: sk.label, jadwal: jadwal.label, status: visiMisi.status,
  };
  const field = Object.hasOwn(fields, sort.key) ? fields[sort.key as keyof typeof fields] : undefined;
  const order = field ? sql`${sort.dir === "desc" ? desc(field) : asc(field)} nulls last` : desc(visiMisi.createdAt);
  const [rows, templates] = await Promise.all([
    db.select({ ...getTableColumns(visiMisi), sk: sk.label, jadwal: jadwal.label }).from(visiMisi)
      .leftJoin(sk, eq(sk.id, visiMisi.pilihSKID)).leftJoin(jadwal, eq(jadwal.id, visiMisi.jadwalVisiMisiID))
      .orderBy(order, asc(visiMisi.id)).limit(500),
    loadWaTemplates(),
  ]);
  const link = (r: (typeof rows)[number]) => {
    if (r.familyId) return `${appUrl()}/portal/pendaftaran-anak`;
    const q = new URLSearchParams({ vm: r.id, fullNameSuami: r.namaAyah ?? "", nomorHpSuami: r.waAyah ?? "", fullNameIstri: r.namaIbu ?? "",
      noHpIstri: r.waIbu ?? "", tanggalPernikahan: r.tglAnniversary ?? "", alamat: r.alamatLengkap ?? "" });
    return `${appUrl()}/pendaftaran?${q}`;
  };
  const pesan = (nama: string | null, tautan: string) => renderTemplate(templates.pendaftaran, { nama: nama ?? "", tautan });

  return (
    <>
      <PageTitle title="Visi Misi" />
      <Card title={`Pendaftar (${rows.length})`}>
        <Table sort={{ query, fields: ["pasangan", "anak", "sk", "jadwal", "status", null] }} head={["Ayah / Ibu", "Anak", "SK", "Jadwal", "Status", "Follow-up"]}>
          {rows.map((r) => {
            const url = link(r);
            const wa1 = waLink(r.waAyah, pesan(r.namaAyah, url)); const wa2 = waLink(r.waIbu, pesan(r.namaIbu, url));
            return (
              <tr key={r.id}>
                <Td><p className="font-medium">{r.namaAyah}</p><p className="text-gray-500">{r.namaIbu}</p></Td>
                <Td>{r.namaAnak}<p className="text-xs text-gray-500">{r.tglLahirAnak}</p></Td>
                <Td>{r.sk ?? "-"}</Td>
                <Td>{r.jadwal ?? "-"}</Td>
                <Td><Badge v={r.status} /></Td>
                <Td><div className="flex min-w-32 flex-wrap gap-2">
                  {wa1 && <a href={wa1} target="_blank" rel="noreferrer" className={detailLinkCls}>WA Ayah</a>}
                  {wa2 && <a href={wa2} target="_blank" rel="noreferrer" className={detailLinkCls}>WA Ibu</a>}
                  {r.registrationSKID && <Link href={`/admin/pendaftaran/${r.registrationSKID}`} className={detailLinkCls}>Pendaftaran</Link>}
                </div></Td>
              </tr>);
          })}
          {!rows.length && <tr><Td colSpan={6} className="text-gray-600">Belum ada pendaftar.</Td></tr>}
        </Table>
      </Card>
    </>
  );
}
