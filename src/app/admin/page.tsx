import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { and, asc, count, eq, gt } from "drizzle-orm";
import { db } from "../../db";
import { registrationSK, registrationSKParents, registrationSKReference, visiMisi } from "../../db/schema";
import { authAccount, interviewSchedule } from "../../db/schema-auth";
import { daftarUlang } from "../../db/schema-admin";
import { nameLinkCls, Card, PageTitle, Table, Td } from "./ui";
import { fmtTgl } from "../../lib/wa";

export const dynamic = "force-dynamic";
type Row = { k: string | boolean | null; n: number };
const tot = (r: Row[]) => r.reduce((a, x) => a + x.n, 0);
const get = (r: Row[], k: string | boolean) => r.find((x) => x.k === k)?.n ?? 0;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function Bars({ rows }: { rows: Row[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (!rows.length) return <p className="text-sm text-gray-600">Belum ada data.</p>;
  return <div className="space-y-3">{[...rows].sort((a, b) => b.n - a.n).map((r, i) => (
    <div key={i}><div className="mb-1 flex justify-between text-sm"><span className="capitalize">{String(r.k ?? "-").replace(/_/g, " ")}</span><b>{r.n}</b></div>
      <div className="h-2 rounded-full bg-gray-100"><div className="h-2 rounded-full bg-blue-600" style={{ width: `${(r.n / max) * 100}%` }} /></div></div>))}</div>;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<SortQuery> }) {
  const query = await searchParams;
  await requireRole(["karyawan"], "/admin");
  const now = new Date();
  const [vmS, regS, perSK, rekom, ivS, duS, pf, rf] = await Promise.all([
    db.select({ k: visiMisi.status, n: count() }).from(visiMisi).groupBy(visiMisi.status),
    db.select({ k: registrationSK.status, n: count() }).from(registrationSK).groupBy(registrationSK.status),
    db.select({ k: registrationSK.pilihSK, n: count() }).from(registrationSK).groupBy(registrationSK.pilihSK),
    db.select({ k: interviewSchedule.recommendation, n: count() }).from(interviewSchedule).where(eq(interviewSchedule.status, "selesai")).groupBy(interviewSchedule.recommendation),
    db.select({ k: interviewSchedule.status, n: count() }).from(interviewSchedule).groupBy(interviewSchedule.status),
    db.select({ k: daftarUlang.status, n: count() }).from(daftarUlang).groupBy(daftarUlang.status),
    db.select({ k: registrationSKParents.isFill, n: count() }).from(registrationSKParents).groupBy(registrationSKParents.isFill),
    db.select({ k: registrationSKReference.isFill, n: count() }).from(registrationSKReference).groupBy(registrationSKReference.isFill),
  ]);
  const next = await db.select({ id: interviewSchedule.id, regId: interviewSchedule.registrationSKID, at: interviewSchedule.scheduledAt, suami: registrationSK.fullNameHusband, istri: registrationSK.fullNameWife, pw: authAccount.name })
    .from(interviewSchedule).innerJoin(registrationSK, eq(registrationSK.id, interviewSchedule.registrationSKID)).innerJoin(authAccount, eq(authAccount.id, interviewSchedule.interviewerId))
    .where(and(eq(interviewSchedule.status, "terjadwal"), gt(interviewSchedule.scheduledAt, now))).orderBy(asc(interviewSchedule.scheduledAt)).limit(5);

  const funnel: [string, number, string][] = [
    ["Pendaftar Visi Misi", tot(vmS), "/admin/visi-misi"], ["Pendaftaran SK", tot(regS), "/admin/pendaftaran"],
    ["Wawancara selesai", get(ivS, "selesai"), "/admin/pendaftaran"], ["Diterima", get(regS, "diterima"), "/admin/pendaftaran?s=diterima"],
    ["Daftar ulang aktif", get(duS, "aktif"), "/admin/daftar-ulang"],
  ];
  const isian: [string, number, number][] = [["Form suami/istri", get(pf, true), tot(pf)], ["Form referensi", get(rf, true), tot(rf)]];

  const ordered = sortRows(next, query, {
    waktu: r => r.at,
    pasangan: r => [r.suami, r.istri].filter(Boolean).join(" "),
    pewawancara: r => r.pw,
  });

  return (
    <>
      <PageTitle title="Dashboard Pendaftaran SK" />
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {funnel.map(([l, n, h], i) => (
          <Link key={l} href={h} className="rounded-2xl border border-gray-200 bg-white p-5 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            <p className="text-sm text-gray-500">{l}</p><p className="mt-2 text-3xl font-bold">{n}</p>
            {i > 0 && <p className="mt-1 text-xs text-gray-600">{pct(n, funnel[i - 1][1])}% dari tahap sebelumnya</p>}
          </Link>))}
      </div>
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Status Visi Misi"><Bars rows={vmS} /></Card>
        <Card title="Status Pendaftaran"><Bars rows={regS} /></Card>
        <Card title="Pendaftaran per SK"><Bars rows={perSK} /></Card>
        <Card title="Rekomendasi Pewawancara"><Bars rows={rekom} /></Card>
        <Card title="Status Daftar Ulang"><Bars rows={duS} /></Card>
        <Card title="Kelengkapan Form">
          <div className="space-y-4">{isian.map(([l, a, b]) => (
            <div key={l}><div className="mb-1 flex justify-between text-sm"><span>{l}</span><b>{a}/{b} ({pct(a, b)}%)</b></div>
              <div className="h-2 rounded-full bg-gray-100"><div className="h-2 rounded-full bg-green-600" style={{ width: `${pct(a, b)}%` }} /></div></div>))}</div>
        </Card>
      </div>
      <Card title="Wawancara terdekat" className="mt-6">
        <Table sort={{ query, fields: ["waktu", "pasangan", "pewawancara"] }} head={["Waktu", "Pasangan", "Pewawancara"]}>
          {ordered.map((r) => <tr key={r.id}><Td>{fmtTgl(r.at)}</Td><Td><Link className={nameLinkCls} href={`/admin/pendaftaran/${r.regId}`}>{r.suami} &amp; {r.istri}</Link></Td><Td>{r.pw}</Td></tr>)}
          {!next.length && <tr><Td colSpan={3} className="text-gray-600">Belum ada jadwal.</Td></tr>}
        </Table>
      </Card>
    </>
  );
}
