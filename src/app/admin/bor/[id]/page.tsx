import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { BorError, borClassSettings } from "@/bor/service";
import { BorForm } from "../change-form";
import { Card, PageTitle, inputCls, btnCls } from "../../ui";

export default async function BorSettings({params,searchParams}:{
  params:Promise<{id:string}>;searchParams:Promise<{q?:string;page?:string}>;
}) {
  const {id} = await params;
  const actor = await requireRole(["admin"],"/admin/bor/"+id);
  const query = await searchParams;
  const search = typeof query.q==="string" ? query.q : "";
  const val=Number(query.page), page = Number.isSafeInteger(val) && val>0 && Number.isSafeInteger((val-1)*30) ? val : 1;
  const data = await borClassSettings(actor,id,search,page).catch(e=>{if(e instanceof BorError)notFound();throw e;});
  const {group,members,officers,candidates} = data;
  const memberIds = new Set(members.map(m=>m.id)), officerIds = new Set(officers.map(o=>o.id));
  const href = (p:number) => "/admin/bor/"+id+"?"+new URLSearchParams({q:search,page:String(p)});
  return <div className="space-y-4">
    <PageTitle title={group.name} home="/admin/bor" homeLabel="Kelas BOR"/>
    <Card title="Pengaturan kelas"><div className="grid gap-4">
      <BorForm fields={{action:"rename",classId:id,previous:group.name}} button="Simpan nama">
        <label>Nama kelas<input className={inputCls} name="name" required maxLength={200} defaultValue={group.name}/></label>
      </BorForm>
      <BorForm fields={{action:group.active?"archive":"restore",classId:id}} button={group.active?"Arsipkan kelas":"Aktifkan kelas"}/>
      <Link className="admin-text-action" href={"/portal/bor/"+id}>{group.active?"Buka absensi kelas":"Lihat riwayat kelas"}</Link>
    </div></Card>
    <Card title="Daftar peserta dan grup asal">{members.length ? <ul className="divide-y">{members.map(m=><li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
      <span>{m.name} · {m.group}{!m.eligible && " · Periksa status dan kelayakan di grup asal"}</span>
      <BorForm fields={{action:"removeMember",classId:id,targetId:m.id}} button="Keluarkan relasi"/>
    </li>)}</ul> : <p>Belum ada peserta. Pilih orang dan grup asal di bawah.</p>}</Card>
    <Card title="Petugas absensi kelas">{officers.length ? <ul className="divide-y">{officers.map(o=><li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
      <span>{o.name}{!o.eligible && " · Akses nonaktif: periksa penugasan grup asal"}</span><BorForm fields={{action:"removeOfficer",classId:id,targetId:o.id}} button="Lepas penugasan"/>
    </li>)}</ul> : <p>Belum ada petugas. Tambahkan peserta dahulu, lalu tunjuk pengurus aktif dari salah satu grup asal.</p>}</Card>
    {group.active && <Card title="Pilih peserta atau petugas"><form className="mb-4 flex flex-wrap items-end gap-2">
      <label>Nama profil atau grup<input name="q" defaultValue={search} className={inputCls}/></label>
      <button className={btnCls}>Cari</button></form>
      {candidates.length ? <ul className="divide-y">{candidates.map(c=><li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
        <span className="mr-auto">{c.name} · {c.group} · {c.officer?"Pengurus":"Anggota"}</span>
        {memberIds.has(c.id) ? <span>Peserta kelas</span> : <BorForm fields={{action:"addMember",classId:id,targetId:c.id}} button="Tambah peserta"/>}
        {c.canAssign && !officerIds.has(c.profileId) && <BorForm fields={{action:"addOfficer",classId:id,targetId:c.profileId}} button="Tugaskan petugas"/>}
      </li>)}</ul> : <p>Tidak ada relasi aktif yang cocok.</p>}
      <nav className="mt-3 flex gap-3" aria-label="Halaman pencarian">{page>1 && <Link className="admin-text-action" href={href(page-1)}>Sebelumnya</Link>}
        {data.hasNext && <Link className="admin-text-action" href={href(page+1)}>Berikutnya</Link>}</nav>
    </Card>}
  </div>;
}
