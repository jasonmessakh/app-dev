import Link from "next/link";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { isAdmin, requireRole } from "@/lib/auth";
import { listTypesWithPolicy, type AttendancePolicy } from "@/group-management/queries";
import { btnGhost, Card, nameLinkCls, PageTitle, Table, Td } from "../../ui";
import { CatalogTabs, home, NameField, Reason } from "../shared";
import { ChangeForm } from "../change-form";
import { PolicyFields } from "./policy-fields";

function policyLabel(policy: AttendancePolicy) {
  if (policy.childClass) {
    const participants = !policy.includeOfficers ? "Anak saja" : policy.splitOfficers ? "Anak dan guru terpisah" : "Anak dan guru digabung";
    return policy.trackCompanions ? participants + " · pendamping keluarga" : participants;
  }
  if (!policy.includeOfficers) return "Anggota saja";
  return policy.splitOfficers ? "Anggota dan pengurus terpisah" : "Anggota dan pengurus digabung";
}

export default async function Types({ searchParams }: { searchParams: Promise<SortQuery> }) {
  const user = await requireRole(["karyawan"], home + "/tipe");
  const admin = isAdmin(user);
  const query = await searchParams;
  const types = sortRows(await listTypesWithPolicy(), query, {
    name: t => t.name, status: t => t.active ? "Aktif" : "Nonaktif", count: t => t.groupCount,
    policy: policyLabel,
  });
  return <div className="space-y-4"><PageTitle title="Tipe Grup" home="/admin/home" homeLabel="Pilih modul" /><CatalogTabs types />
    <Card title="Daftar tipe" action={admin && <Link className={btnGhost} href={home + "/tipe/rekonsiliasi"}>Rekonsiliasi pendamping</Link>}>
      <Table head={["Tipe","Status","Jumlah grup","Aturan absensi", ...(admin ? ["Tindakan"] : [])]} sort={{ query, fields: ["name","status","count","policy",null] }}>
      {types.map(t => <tr key={t.id} data-type-id={t.id}><Td>{t.name}</Td><Td>{t.active ? "Aktif" : "Nonaktif"}</Td><Td>{t.groupCount
        ? <Link className={nameLinkCls} href={home + "?typeId=" + t.id} aria-label={`Lihat ${t.groupCount} grup bertipe ${t.name}`}>{t.groupCount} grup</Link>
        : "Belum dipakai"}</Td><Td>{policyLabel(t)}</Td>
        {admin && <Td><details><summary className="admin-disclosure">Kelola tipe<span className="sr-only"> {t.name}</span></summary><div className="mt-3 grid gap-4">
          <ChangeForm primary action="editType" fields={{typeId:t.id}} button="Simpan nama"><NameField value={t.name} label="Nama tipe" /></ChangeForm>
          <ChangeForm primary action="setAttendancePolicy" fields={{typeId:t.id, policyVersion:String(t.version)}} button="Simpan aturan absensi">
            <PolicyFields key={t.version} policy={t} /><Reason />
          </ChangeForm>
          <ChangeForm action="setTypeActive" fields={{typeId:t.id, active:String(!t.active)}} button={t.active ? "Nonaktifkan tipe" : "Aktifkan tipe"}
            confirm={t.active
              ? `Nonaktifkan tipe ${t.name}? Saat ini ada ${t.groupCount} grup dengan tipe ini. Status dan penempatan grup tersebut dipertahankan. Untuk grup baru atau perubahan tipe, pilih tipe aktif.`
              : `Aktifkan kembali tipe ${t.name} agar bisa dipilih untuk grup baru dan perubahan tipe?`}><Reason /></ChangeForm>
        </div></details></Td>}</tr>)}
      {!types.length && <tr><Td colSpan={admin ? 5 : 4}>Belum ada tipe grup.</Td></tr>}
    </Table></Card>
    {admin && <Card title="Tambah tipe grup"><ChangeForm primary action="createType" button="Buat tipe"><NameField label="Nama tipe baru" /></ChangeForm></Card>}
  </div>;
}
