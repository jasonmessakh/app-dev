import { readSort, type SortQuery } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { asc, count, desc, eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { registrationSK } from "../../../db/schema";
import { btnCls, Badge, Card, detailLinkCls, PageTitle, Table, Td } from "../ui";

export const dynamic = "force-dynamic";

const STATUS = ["semua", "diajukan", "diterima", "ditolak", "ditunda", "tidak_lanjut"];

export default async function Page({ searchParams }: { searchParams: Promise<SortQuery> }) {
  await requireRole(["karyawan"], "/admin/pendaftaran");
  const query = await searchParams;
  const s = typeof query.s === "string" && STATUS.includes(query.s) ? query.s : "semua";
  const filters = new URLSearchParams();
  for (const key of ["s", "sort", "dir"]) {
    const value = query[key];
    if (typeof value === "string") filters.set(key, value);
  }
  function href(key: string, value: string) {
    const params = new URLSearchParams(filters);
    params.set(key, value);
    return "?" + params.toString();
  }
  const sort = readSort(query);
  const fields = {
    pasangan: sql`lower(concat_ws(' ', ${registrationSK.fullNameHusband}, ${registrationSK.fullNameWife}))`,
    hp: registrationSK.hpHusband, sk: registrationSK.pilihSK, periode: registrationSK.periode, status: registrationSK.status,
  };
  const field = Object.hasOwn(fields, sort.key) ? fields[sort.key as keyof typeof fields] : undefined;
  const order = field ? sql`${sort.dir === "desc" ? desc(field) : asc(field)} nulls last` : desc(registrationSK.createdAt);
  const base = db.select({ id: registrationSK.id, suami: registrationSK.fullNameHusband, istri: registrationSK.fullNameWife,
    hp: registrationSK.hpHusband, sk: registrationSK.pilihSK, periode: registrationSK.periode, status: registrationSK.status }).from(registrationSK);
  const where = s === "semua" ? undefined : eq(registrationSK.status, s);
  const [{ total }] = await db.select({ total: count() }).from(registrationSK).where(where);
  const size = 50;
  const pages = Math.max(1, Math.ceil(total / size));
  const requested = Number(query.page);
  const page = Number.isSafeInteger(requested) ? Math.min(pages, Math.max(1, requested)) : 1;
  const offset = (page - 1) * size;
  const rows = await base.where(where).orderBy(order, asc(registrationSK.id)).limit(size).offset(offset);

  return (
    <>
      <PageTitle title="Pendaftaran SK" />
      <section aria-label="Filter pendaftaran" className="mb-4 space-y-3 rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Status pendaftaran</h2>
          <a href={`/admin/export?pendaftaran=${s}`} className={btnCls}>Unduh CSV sesuai filter</a>
        </div>
        <nav aria-label="Pilih status" className="flex flex-wrap gap-2">
          {STATUS.map((x) => <Link key={x} href={href("s", x)} aria-current={x === s ? "page" : undefined}
            className={`rounded-lg border px-3 py-1.5 text-sm capitalize ${x === s ? "border-blue-700 bg-blue-50 font-semibold text-blue-900" : "border-gray-300 text-gray-700 hover:bg-gray-50"}`}>{x.replace("_", " ")}</Link>)}
        </nav>
      </section>
      <p className="mb-2 text-sm text-gray-600">{total ? `${offset + 1}–${offset + rows.length} dari ${total} pendaftaran` : "0 pendaftaran"}</p>
      <Card>
        <Table sort={{ query, fields: ["pasangan", "hp", "sk", "periode", "status", null] }} head={["Pasangan", "No. HP", "SK", "Periode", "Status", ""]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <Td><p className="font-medium">{r.suami}</p><p className="text-gray-500">{r.istri}</p></Td>
              <Td>{r.hp}</Td><Td>{r.sk}</Td><Td>{r.periode}</Td><Td><Badge v={r.status} /></Td>
              <Td><Link href={`/admin/pendaftaran/${r.id}`} className={detailLinkCls} aria-label={`Detail pendaftaran: ${[r.suami, r.istri].filter(Boolean).join(" dan ") || r.id}`}>Detail</Link></Td>
            </tr>))}
          {!rows.length && <tr><Td colSpan={6} className="text-gray-600">Belum ada pendaftaran dengan status ini.</Td></tr>}
        </Table>
      </Card>
      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <a href="/admin/export" className="admin-text-action">Unduh rekap lengkap Visi Misi dan SK</a>
        {pages > 1 && <nav aria-label="Halaman daftar" className="flex items-center gap-4">
          {page > 1 && <Link className="admin-text-action" href={href("page", String(page - 1))}>Sebelumnya</Link>}
          <span>Halaman {page} dari {pages}</span>
          {page < pages && <Link className="admin-text-action" href={href("page", String(page + 1))}>Berikutnya</Link>}
        </nav>}
      </footer>
    </>
  );
}
