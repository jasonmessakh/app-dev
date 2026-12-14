import Link from "next/link";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { notFound } from "next/navigation";
import { isAdmin, requireRole } from "@/lib/auth";
import { getGroupProfile, getProfileMemberships, listGroups } from "@/group-management/queries";
import { Card, nameLinkCls, PageTitle, Table, Td } from "../../../ui";
import { home } from "../../shared";
import { MemberControls } from "../../member-controls";

export default async function ProfileGroups({params, searchParams}: {params:Promise<{id:string}>; searchParams:Promise<SortQuery>}) {
  const {id} = await params;
  const user = await requireRole(["karyawan"], home + "/profil/" + id);
  const profile = await getGroupProfile(id);
  if (!profile) notFound();
  const [rows, groups] = await Promise.all([getProfileMemberships(id), listGroups()]);
  const query = await searchParams;
  const memberships = sortRows(rows, query, {
    group: m => m.groupName, status: m => m.member ? m.status : "Tidak terdaftar sebagai anggota",
    officer: m => m.officer ? m.status : null,
  });
  const byId = new Map(groups.map(g => [g.id,g]));
  return <div className="space-y-4"><PageTitle title={profile.name} home={home} homeLabel="Manajemen Grup" />
    <Card title="Keanggotaan dan penugasan"><p className="mb-4">Keluarga · {profile.family || "Belum tercatat"}</p>
      <Table head={["Grup","Status keanggotaan","Pengurus","Tindakan"]} sort={{ query, fields: ["group","status","officer",null] }}>{memberships.map(m => {
        const group = byId.get(m.groupId);
        return <tr key={m.groupId}><Td><Link className={nameLinkCls} href={home + "/" + m.groupId}>{m.groupName}</Link>{!m.active && " (diarsipkan)"}</Td>
          <Td>{m.member ? m.status : "Tidak terdaftar sebagai anggota"}</Td><Td>{m.officer ? m.status : "—"}</Td>
          <Td>{group && <MemberControls person={{...profile,...m}} group={group} destinations={groups} admin={isAdmin(user)} />}</Td></tr>;
      })}{!memberships.length && <tr><Td colSpan={4}>Belum ada keanggotaan atau penugasan.</Td></tr>}</Table>
    </Card>
  </div>;
}
