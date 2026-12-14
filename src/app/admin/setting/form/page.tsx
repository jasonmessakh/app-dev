import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { db } from "../../../../db";
import { form, formVersion } from "../../../../db/schema-forms";
import { detailLinkCls, Card, PageTitle, Table, Td } from "../../ui";

export default async function Page({ searchParams }: { searchParams: Promise<SortQuery> }) {
  const query = await searchParams;
  await requireRole(["karyawan"], "/admin/setting/form");
  const rows = await db.select({ id: form.id, code: form.code, title: form.title, versi: count(formVersion.id) })
    .from(form).leftJoin(formVersion, eq(formVersion.formId, form.id)).groupBy(form.id).orderBy(asc(form.title));

  const ordered = sortRows(rows, query, {
    form: r => r.title,
    kode: r => r.code,
    versi: r => r.versi,
  });

  return (
    <>
      <PageTitle title="Form Builder" crumbs={[["Setting", "/admin/setting"]]} />
      <Card title="Daftar form">
        <Table sort={{ query, fields: ["form", "kode", "versi", null] }} head={["Form", "Kode", "Jumlah versi", ""]}>
          {ordered.map((r) => (
            <tr key={r.id}>
              <Td className="font-medium">{r.title}</Td><Td>{r.code}</Td><Td>{r.versi}</Td>
              <Td><Link href={`/admin/setting/form/${r.code}`} className={detailLinkCls} aria-label={`Kelola ${r.title}`}>Kelola</Link></Td>
            </tr>))}
          {!rows.length && <tr><Td colSpan={4} className="text-gray-600">Belum ada formulir untuk dikelola.</Td></tr>}
        </Table>
      </Card>
    </>
  );
}
