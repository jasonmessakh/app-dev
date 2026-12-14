import Link from "next/link";
import { readSort, withDefaultSort, type SortQuery } from "@/lib/admin-sort";
import { listFamilies } from "@/family-directory/queries";
import { requestedPage } from "@/hr/components/request-pagination";
import { requireRole } from "@/lib/auth";
import { btnCls, btnGhost, Card, inputCls, PageTitle, Table, Td, nameLinkCls } from "../ui";

const path = "/admin/keluarga";

const familySortFields = ["name", "memberCount"] as const;

export default async function FamiliesPage({ searchParams }: { searchParams: Promise<SortQuery> }) {
  await requireRole(["admin"], path);
  const params = withDefaultSort(await searchParams, "name", familySortFields);
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const { key, dir } = readSort(params);
  const { families, total, page, pageCount } = await listFamilies(q, requestedPage(params.page), key, dir);

  function linkToPage(number: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (key) { params.set("sort", key); params.set("dir", dir); }
    params.set("page", String(number));
    return path + "?" + params.toString();
  }

  return <>
    <PageTitle title="Direktori Keluarga" home="/admin/home" homeLabel="Pilih modul" />
    <Card title={`Daftar keluarga (${total})`}>
      <form method="get" action={path} className="mb-4 flex flex-wrap items-end gap-2">
        {key && <><input type="hidden" name="sort" value={key} /><input type="hidden" name="dir" value={dir} /></>}
        <label className="w-full max-w-sm text-sm font-medium">Nama keluarga
          <input className={inputCls} name="q" type="search" defaultValue={q} />
        </label>
        <button className={btnCls}>Cari</button>
        {q && <Link className={btnGhost} href={path}>Hapus pencarian</Link>}
      </form>
      <Table head={["Nama keluarga", "Jumlah anggota"]} sort={{ query: params, fields: familySortFields }}>
        {families.map(f => <tr key={f.id}>
          <Td><Link className={nameLinkCls} href={path + "/" + f.id}>{f.name}</Link></Td>
          <Td>{f.memberCount}</Td>
        </tr>)}
        {!families.length && <tr><Td colSpan={2}>{q ? "Keluarga tidak ditemukan." : "Belum ada keluarga."}</Td></tr>}
      </Table>
      {pageCount > 1 && <nav aria-label="Halaman daftar keluarga" className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        {page > 1 && <Link className={btnGhost} href={linkToPage(page - 1)}>Sebelumnya</Link>}
        <span>Halaman {page} dari {pageCount}</span>
        {page < pageCount && <Link className={btnGhost} href={linkToPage(page + 1)}>Berikutnya</Link>}
      </nav>}
    </Card>
  </>;
}
