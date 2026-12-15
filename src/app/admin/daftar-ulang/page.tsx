import { sortRows } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { registrationSK } from "../../../db/schema";
import { daftarUlang } from "../../../db/schema-admin";
import { fmtTgl } from "../../../lib/wa";
import { detailLinkCls, Badge, Card, PageTitle, Table, Td } from "../ui";
import { ActivationPanel } from "./activation-panel";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ pilih?: string; activation?: string }>;
}) {
  await requireRole(["karyawan"], "/admin/daftar-ulang");
  const query = await searchParams;
  const { pilih, activation } = query;
  const rows = await db.select({
    id: registrationSK.id, member: registrationSK.isMember, father: registrationSK.fullNameHusband, mother: registrationSK.fullNameWife,
    sk: registrationSK.pilihSK, status: daftarUlang.status, filledAt: daftarUlang.filledAt, activatedAt: daftarUlang.activatedAt,
  }).from(registrationSK)
    .leftJoin(daftarUlang, eq(daftarUlang.registrationSKID, registrationSK.id))
    .where(eq(registrationSK.status, "diterima")).orderBy(desc(registrationSK.createdAt));
  const selected = rows.find(row => row.id === pilih);
  const [du] = selected ? await db.select({
    id: daftarUlang.id, registrationSKID: daftarUlang.registrationSKID, data: daftarUlang.data, status: daftarUlang.status, filledAt: daftarUlang.filledAt,
  }).from(daftarUlang).where(eq(daftarUlang.registrationSKID, selected.id)) : [];

  const ordered = sortRows(rows, query, {
    pasangan: r => [r.father, r.mother].filter(Boolean).join(" "),
    sk: r => r.sk,
    status: r => r.status ?? "belum_dibuat",
    diisi: r => r.filledAt,
    diaktifkan: r => r.activatedAt,
  });

  return (
    <>
      <PageTitle title="Daftar Ulang" />
      <div className="space-y-5">
        {selected && du ? <section id="aktivasi" className="scroll-mt-4">
          <Card title={`${selected.father || "–"} & ${selected.mother || "–"}`} action={<Badge v={du.status} />}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-gray-600">SK {selected.sk || "belum diisi"}</span>
              <Link className="admin-text-action" href="/admin/daftar-ulang">Tutup panel</Link>
            </div>
            <ActivationPanel query={query} du={du} origin="daftar-ulang" issue={activation} />
          </Card>
        </section> : (pilih || activation === "state") && <p role="alert" className="text-sm text-red-700">Daftar ulang yang dipilih belum tersedia atau pendaftarannya sudah tidak berstatus diterima.</p>}
        <Card title={`Keluarga diterima (${rows.length})`}>
          <Table sort={{ query, fields: ["pasangan", "sk", "status", "diisi", "diaktifkan", null] }} head={["Pasangan", "SK", "Status daftar ulang", "Diisi", "Diaktifkan", "Tindakan"]}>
            {ordered.map(r => (
              <tr key={r.id}>
                <Td className="font-medium">{[r.father, r.mother].filter(Boolean).join(" & ")}</Td><Td>{r.sk}</Td>
                <Td><Badge v={r.status ?? "belum_dibuat"} /></Td><Td>{r.filledAt ? fmtTgl(r.filledAt) : "-"}</Td><Td>{r.activatedAt ? fmtTgl(r.activatedAt) : "-"}</Td>
                <Td><div className="flex flex-wrap gap-x-3 gap-y-2">
                  {(r.status === "terisi" || r.status === "aktif") && <Link className={detailLinkCls} prefetch={false}
                    href={`/admin/daftar-ulang?pilih=${r.id}#aktivasi`}>{r.status === "terisi" ? "Tinjau dan aktifkan" : r.member ? "Lihat aktivasi" : "Periksa akses"}</Link>}
                  <Link className={detailLinkCls} href={`/admin/pendaftaran/${r.id}`} aria-label={`Kelola pendaftaran ${r.father || ""} dan ${r.mother || ""}`}>Kelola</Link>
                </div></Td>
              </tr>))}
            {!rows.length && <tr><Td colSpan={6} className="text-gray-600">Belum ada pendaftaran yang diterima.</Td></tr>}
          </Table>
        </Card>
      </div>
    </>
  );
}
