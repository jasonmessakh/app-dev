import { notFound } from "next/navigation";
import { profilePhotoSrc } from "@/app/profil/photo";
import { directoryDate, profileSections } from "@/family-directory/profile-fields";
import { readSort, type SortQuery } from "@/lib/admin-sort";
import { getFamilyMember } from "@/family-directory/queries";
import { requireRole } from "@/lib/auth";
import { Card, PageTitle, Table, Td } from "../../../../ui";

type Params = { familyId: string; profileId: string };

function displayField(key: string, value: string | boolean | number | null) {
  if (value === null || (typeof value === "string" && !value.trim())) return "Belum tercatat";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  if (key === "birthday") return directoryDate(String(value));
  if (key === "created_at") return String(value).replace("T", " ");
  if (key === "foto_profile") {
    const src = profilePhotoSrc(String(value));
    return src ? <img src={src} alt="Foto profil anggota" referrerPolicy="no-referrer" width={96} height={96} className="rounded-lg object-contain" />
      : "Foto tersimpan dalam format lama";
  }
  return value;
}

export default async function FamilyMemberPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<SortQuery> }) {
  const { familyId, profileId } = await params;
  const familyPath = "/admin/keluarga/" + encodeURIComponent(familyId);
  await requireRole(["admin"], familyPath + "/anggota/" + encodeURIComponent(profileId));
  const query = await searchParams;
  const { key, dir } = readSort(query);
  const member = await getFamilyMember(familyId, profileId, key, dir);
  if (!member) notFound();

  return <>
    <PageTitle title={member.name} home="/admin/home" homeLabel="Pilih modul"
      crumbs={[["Direktori Keluarga", "/admin/keluarga"], [member.familyName, familyPath]]} />
    <p className="mb-4 text-sm text-gray-700">Peran dalam keluarga · {member.familyRole ?? "Belum tercatat"}</p>
    {profileSections.map(section => <Card key={section.title} title={section.title} className="mb-4">
      {section.title === "Penanda pada profil" && <p className="mb-3 text-sm text-gray-600">Nilai tersimpan pada profil. Hak akses akun mengikuti penugasan di modul Akun dan Peran.</p>}
      <dl className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
        {section.fields.map(([field, label]) => <div key={field} className="min-w-0">
          <dt className="text-gray-600">{label}</dt>
          <dd className="whitespace-pre-wrap break-words">{displayField(field, member.profile[field])}</dd>
        </div>)}
      </dl>
    </Card>)}
    <Card title="Grup yang diikuti">
      <Table head={["Nama grup", "Status grup", "Status keanggotaan"]} sort={{ query, fields: ["name", "active", "status"] }}>
        {member.groups.map(g => <tr key={g.id}>
          <Td>{g.name}</Td><Td>{g.active ? "Aktif" : "Diarsipkan"}</Td><Td>{g.status}</Td>
        </tr>)}
        {!member.groups.length && <tr><Td colSpan={3}>Belum ada keanggotaan grup.</Td></tr>}
      </Table>
    </Card>
  </>;
}
