import Link from "next/link";
import { notFound } from "next/navigation";
import { readSort, withDefaultSort, type SortQuery } from "@/lib/admin-sort";
import { directoryDate } from "@/family-directory/profile-fields";
import { getFamily } from "@/family-directory/queries";
import { requireRole } from "@/lib/auth";
import { Card, PageTitle, Table, Td, nameLinkCls } from "../../ui";

const memberSortFields = ["name", "familyRole", "birthday"] as const;

export default async function FamilyPage({ params, searchParams }: { params: Promise<{ familyId: string }>; searchParams: Promise<SortQuery> }) {
  const { familyId } = await params;
  const path = "/admin/keluarga/" + encodeURIComponent(familyId);
  await requireRole(["admin"], path);
  const query = withDefaultSort(await searchParams, "name", memberSortFields);
  const { key, dir } = readSort(query);
  const family = await getFamily(familyId, key, dir);
  if (!family) notFound();

  return <>
    <PageTitle title={family.name} home="/admin/home" homeLabel="Pilih modul" crumbs={[["Direktori Keluarga", "/admin/keluarga"]]} />
    <Card title="Data keluarga" className="mb-4">
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="text-gray-600">Alamat keluarga</dt><dd className="whitespace-pre-wrap break-words">{family.address ?? "Belum tercatat"}</dd></div>
        <div><dt className="text-gray-600">Tanggal pernikahan</dt><dd>{directoryDate(family.marriageDate)}</dd></div>
      </dl>
    </Card>
    <Card title={`Anggota keluarga (${family.members.length})`}>
      <Table head={["Nama profil", "Peran dalam keluarga", "Tanggal lahir"]} sort={{ query, fields: memberSortFields }}>
        {family.members.map(p => <tr key={p.profileId}>
          <Td><Link className={nameLinkCls} href={path + "/anggota/" + p.profileId}>{p.name}</Link></Td>
          <Td>{p.familyRole ?? "Belum tercatat"}</Td>
          <Td>{directoryDate(p.birthday)}</Td>
        </tr>)}
        {!family.members.length && <tr><Td colSpan={3}>Belum ada anggota keluarga yang terhubung.</Td></tr>}
      </Table>
    </Card>
  </>;
}
