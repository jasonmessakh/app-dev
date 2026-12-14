import Link from "next/link";
import { SortMenu } from "@/components/admin-sort";
import { readSort, sortRows, type SortQuery } from "@/lib/admin-sort";
import { notFound } from "next/navigation";
import { isAdmin, requireRole } from "@/lib/auth";
import { getGroup, listGroups, listHistory, listPeople, listTypes, searchProfiles } from "@/group-management/queries";
import { btnCls, btnGhost, Card, detailLinkCls, inputCls, nameLinkCls, PageTitle, Table, Td } from "../../ui";
import { ChangeForm } from "../change-form";
import { MemberControls } from "../member-controls";
import { home, KeepFields, NameField, queryText, Reason, Tabs, TypeSelect } from "../shared";

type Props = {params:Promise<{id:string}>;searchParams:Promise<SortQuery>};
export default async function GroupDetail({params,searchParams}:Props) {
  const {id} = await params;
  const path = home + "/" + id;
  const user = await requireRole(["karyawan"], path);
  const admin = isAdmin(user);
  const group = await getGroup(id);
  if (!group) notFound();
  const query = await searchParams;
  const tab = queryText(query.tab) || "anggota";
  const q = queryText(query.q);
  const person = queryText(query.person);
  const officers = tab === "pengurus";
  const history = tab === "riwayat";
  const [people,profiles,types,historyRows,destinations] = await Promise.all([
    history ? [] : listPeople(id), q.trim() && !history ? searchProfiles(q, readSort(query, "profiles")) : [],
    (admin || history) ? listTypes() : [], history ? listHistory(id) : [], person ? listGroups({status:"active"}) : [],
  ]);
  const shown = sortRows(people.filter(p => officers ? p.officer : p.member), query, {
    name: p => p.name, family: p => p.family, status: p => p.status,
    role: p => [p.member && "Anggota", p.officer && "Pengurus"].filter(Boolean).join(", "),
  });
  const events = sortRows(historyRows, query, {
    time: e => e.createdAt, actor: e => e.actorName, action: e => e.actionLabel,
    profile: e => e.profileName, reason: e => e.reason,
  });
  const typeNames = new Map(types.map(type => [type.id, type.name]));
  const historyType = (type: unknown) => typeof type === "string" ? typeNames.get(type) || type : "Tanpa tipe";
  const selected = people.find(p => p.profileId === person);
  return <div className="space-y-4"><PageTitle title={group.name} home={home} homeLabel="Manajemen Grup" />
    <Card><div className="flex flex-wrap gap-4 text-sm"><strong>{group.typeName}</strong><span>{group.active ? "Aktif" : "Diarsipkan"}</span>
      <span>{group.memberCount} anggota aktif</span><span>{group.officerCount} pengurus aktif</span>
      {group.active && !group.officerCount && <strong className="text-amber-800">Belum Ada Pengurus</strong>}</div>
      {!group.active && <p className="mt-3 text-sm">Selama grup diarsipkan, pengurus tidak dapat membuka absensi grup ini. Data sesi terdahulu dapat ditinjau di <Link className={btnGhost} href="/admin/absensi-anggota">laporan absensi</Link>.</p>}
    </Card>
    <Tabs items={[["Anggota",path],["Pengurus",path+"?tab=pengurus"],["Riwayat",path+"?tab=riwayat"]]} current={history ? "Riwayat" : officers ? "Pengurus" : "Anggota"} />
    {history ? <Card title="Riwayat perubahan"><Table head={["Waktu (WIB)","Petugas","Perubahan","Profil","Alasan"]} sort={{ query, fields: ["time","actor","action","profile","reason"] }}>
      {events.map(e => <tr key={e.id}><Td>{new Date(e.createdAt).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})}</Td><Td>{e.actorName}</Td>
        <Td>{e.actionLabel}
          {e.action === "moveMember" && e.otherGroupName && (e.after.member ? " dari " : " ke ") + e.otherGroupName}
          {e.action === "setOfficer" && (e.after.officer ? " · Ditunjuk" : " · Dilepas")}
          {e.action === "setGroupActive" && (e.after.active ? " · Diaktifkan" : " · Diarsipkan")}
          {e.action === "editGroup" && e.before.name !== e.after.name && <p>{String(e.before.name ?? "")} → {String(e.after.name ?? "")}</p>}
          {e.action === "editGroup" && e.before.typeId !== e.after.typeId && <p>Tipe grup: {historyType(e.before.typeId)} → {historyType(e.after.typeId)}</p>}
          {e.action === "setStatus" && (typeof e.before.status === "string" || typeof e.after.status === "string") && <p>{String(e.before.status ?? "Kosong")} → {String(e.after.status ?? "Kosong")}</p>}
        </Td><Td>{e.profileName || "—"}</Td><Td>{e.reason || "—"}</Td></tr>)}
      {!events.length && <tr><Td colSpan={5}>Belum ada perubahan yang dicatat.</Td></tr>}</Table></Card> : <>
      <Card title={officers ? "Pengurus grup" : "Anggota grup"}><Table head={["Nama","Keluarga","Status","Peran","Tindakan"]} sort={{ query, fields: ["name","family","status","role",null] }}>
        {shown.map(p => <tr key={p.profileId}><Td><Link href={home + "/profil/" + p.profileId} className={nameLinkCls}>{p.name}</Link></Td><Td>{p.family || "—"}</Td>
          <Td>{p.status}</Td><Td>{[p.member && "Anggota",p.officer && "Pengurus"].filter(Boolean).join(", ")}</Td>
          <Td><Link href={path + "?tab=" + (officers ? "pengurus" : "anggota") + "&person=" + p.profileId + "#kelola"} className={detailLinkCls}>Kelola<span className="sr-only"> {p.name}</span></Link></Td></tr>)}
        {!shown.length && <tr><Td colSpan={5}>{officers ? "Belum ada pengurus yang ditugaskan." : "Belum ada anggota di grup ini."}</Td></tr>}</Table></Card>
      {selected && <section id="kelola"><Card title={"Penugasan " + selected.name}><MemberControls expanded group={group} person={selected} admin={admin} destinations={destinations} /></Card></section>}
      {group.active && (!officers || admin) && <Card title={officers ? "Tunjuk pengurus" : "Tambah anggota"}>
        <form className="flex flex-wrap items-end gap-2"><input type="hidden" name="tab" value={tab} />
          <KeepFields query={query} names={["sort","dir","profiles_sort","profiles_dir"]} />
          <label>Nama profil<input className={inputCls} name="q" defaultValue={q} required /></label><button className={btnCls}>Cari</button></form>
        {q.trim() && <><SortMenu query={query} scope="profiles" fields={[["name","Nama"],["family","Keluarga"]]} /><ul className="mt-3 divide-y">{profiles.map(p => {
          const current = people.find(row => row.profileId === p.profileId);
          const assigned = officers ? current?.officer && current.status === "Aktif" : current?.member;
          const needsActivation = officers && current?.member && current.status !== "Aktif";
          return <li key={p.profileId} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span><Link href={home + "/profil/" + p.profileId} className={nameLinkCls}>{p.name}</Link> · {p.family || "Keluarga belum tercatat"}</span>
            {needsActivation ? <span>Aktifkan keanggotaan terlebih dahulu.</span> : assigned ? <span>{current?.status}</span> : <ChangeForm action={officers ? "setOfficer" : "addMember"} fields={{groupId:id, profileId:p.profileId,active:"true"}} button={officers ? "Tetapkan pengurus" : "Tambah anggota"} />}</li>;
        })}{!profiles.length && <li>Profil tidak ditemukan.</li>}</ul></>}</Card>}
    </>}
    {admin && <Card><details><summary className="admin-disclosure">Pengaturan grup</summary><div className="mt-4 grid gap-5">
      <ChangeForm primary action="editGroup" fields={{groupId:id}} button="Simpan grup"><NameField label="Nama grup" value={group.name} /><TypeSelect types={types} current={group.typeId} />
        <p className="text-sm text-gray-600">Sesi yang dibuka setelah perubahan memakai aturan tipe terpilih. Sesi yang sudah dibuka tetap memakai daftar peserta semula.</p>
      </ChangeForm>
      <ChangeForm action="setGroupActive" fields={{groupId:id,active:String(!group.active)}} button={group.active ? "Arsipkan grup" : "Aktifkan kembali grup"}
        confirm={group.active
          ? `Arsipkan ${group.name} dengan ${group.memberCount} anggota aktif dan ${group.officerCount} pengurus aktif? Grup ini dikeluarkan dari pilihan daftar ulang. Pengurus kehilangan akses untuk membuka atau melanjutkan sesi absensi lama dan memulai sesi baru. Data anggota, riwayat, dan laporan semester Admin tetap tersedia.`
          : `Aktifkan kembali ${group.name}? Pengurus dengan penugasan aktif dapat mengakses absensi grup lagi.`}><Reason /></ChangeForm>
    </div></details></Card>}
  </div>;
}
