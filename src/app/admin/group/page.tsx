import Link from "next/link";
import { SortMenu } from "@/components/admin-sort";
import { readSort, sortRows, type SortQuery } from "@/lib/admin-sort";
import { isAdmin, requireRole } from "@/lib/auth";
import { listGroups, listTypes, searchProfiles } from "@/group-management/queries";
import { btnCls, btnGhost, Card, inputCls, nameLinkCls, PageTitle, Table, Td } from "../ui";
import { CatalogTabs, home, KeepFields, NameField, queryText, TypeSelect } from "./shared";
import { ChangeForm } from "./change-form";

export default async function Groups({searchParams}: {searchParams: Promise<SortQuery>}) {
  const user = await requireRole(["karyawan"], home);
  const params = await searchParams;
  const q = queryText(params.q);
  const typeId = queryText(params.typeId);
  const status = queryText(params.status);
  const withoutOfficer = queryText(params.withoutOfficer);
  const person = queryText(params.person);
  const [matches, types, profiles] = await Promise.all([
    listGroups({q, typeId, status, withoutOfficer:withoutOfficer === "1"}), listTypes(),
    person?.trim() ? searchProfiles(person, readSort(params, "profiles")) : [],
  ]);
  const groups = sortRows(matches, params, {
    name: g => g.name, type: g => g.typeName, status: g => g.active ? "Aktif" : "Diarsipkan",
    members: g => g.memberCount, officers: g => g.officerCount,
  });
  return <div className="space-y-4"><PageTitle title="Manajemen Grup" home="/admin/home" homeLabel="Pilih modul" /><CatalogTabs />
    <Card title="Daftar Grup"><form className="mb-5 flex flex-wrap items-end gap-3">
      <KeepFields query={params} names={["sort", "dir", "person", "profiles_sort", "profiles_dir"]} />
      <label>Nama grup<input name="q" defaultValue={q} className={inputCls} /></label>
      <label>Tipe<select name="typeId" defaultValue={typeId ?? ""} className={inputCls}><option value="">Semua tipe</option>
        {types.map(t => <option key={t.id} value={t.id}>{t.name}{t.active ? "" : " (nonaktif)"}</option>)}</select></label>
      <label>Status<select name="status" defaultValue={status ?? ""} className={inputCls}><option value="">Semua status</option><option value="active">Aktif</option><option value="archived">Diarsipkan</option></select></label>
      <label className="py-2"><input type="checkbox" value="1" name="withoutOfficer" defaultChecked={withoutOfficer === "1"} /> Belum Ada Pengurus</label>
      <button className={btnCls}>Terapkan</button><Link href={home} className={btnGhost}>Reset</Link>
    </form><Table head={["Grup","Tipe","Status","Anggota aktif","Pengurus aktif"]} sort={{ query: params, fields: ["name","type","status","members","officers"] }}>
      {groups.map(g => <tr key={g.id}><Td><Link className={nameLinkCls} href={home + "/" + g.id}>{g.name}</Link></Td><Td>{g.typeName}</Td>
        <Td>{g.active ? "Aktif" : "Diarsipkan"}</Td><Td>{g.memberCount}</Td><Td>{g.active && !g.officerCount ? <strong className="text-amber-800">Belum Ada Pengurus</strong> : g.officerCount}</Td></tr>)}
      {!groups.length && <tr><Td colSpan={5}>Tidak ada grup yang sesuai.</Td></tr>}</Table></Card>
    <Card title="Cari profil"><form className="flex flex-wrap items-end gap-2"><KeepFields query={params} names={["q","typeId","status","withoutOfficer","sort","dir","profiles_sort","profiles_dir"]} /><label>Nama orang<input className={inputCls} name="person" required defaultValue={person} /></label><button className={btnCls}>Cari profil</button></form>
      {person?.trim() && <><SortMenu query={params} scope="profiles" fields={[["name","Nama"],["family","Keluarga"]]} /><ul className="mt-3 divide-y">{profiles.map(p => <li key={p.profileId} className="py-2"><Link className={nameLinkCls} href={home + "/profil/" + p.profileId}>{p.name}</Link> · {p.family || "Keluarga belum tercatat"}</li>)}
      {!profiles.length && <li>Profil tidak ditemukan.</li>}</ul></>}</Card>
    {isAdmin(user) && <Card title="Tambah grup">{types.some(t => t.active)
      ? <ChangeForm primary action="createGroup" button="Buat grup"><NameField label="Nama grup" /><TypeSelect types={types} /></ChangeForm>
      : <p>Buat atau aktifkan tipe terlebih dahulu di <Link className={btnGhost} href={home + "/tipe"}>Tipe Grup</Link>.</p>}
    </Card>}
  </div>;
}
