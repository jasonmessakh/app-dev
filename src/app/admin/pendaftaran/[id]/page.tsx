import { FieldLabel } from "../../field-label";
import { SortMenu } from "@/components/admin-sort";
import { sortRows } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import { interviewerAccess } from "@/db/interviewer-access";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "../../../../db";
import { registrationSK, registrationSKChildren, registrationSKParents, registrationSKReference } from "../../../../db/schema";
import { authAccount, interviewSchedule } from "../../../../db/schema-auth";
import { attendanceRecord, attendanceSession, daftarUlang } from "../../../../db/schema-admin";
import { applicationOwner, registrationHome } from "@/lib/sk-household";
import { buatDU } from "../../daftar-ulang/actions";
import { ActivationPanel } from "../../daftar-ulang/activation-panel";
import { CopyFamilyLink } from "../../daftar-ulang/copy-family-link";
import { renderTemplate } from "@/lib/wa-template";
import { loadWaTemplates } from "@/lib/sk-module-settings";
import { getAnswers } from "../../../../lib/answers";
import { appUrl, fmtTgl, waLink } from "../../../../lib/wa";
import { detailLinkCls, Badge, btnCls, btnDanger, btnGhost, Card, inputCls, PageTitle, Table, Td } from "../../ui";
import { batalkanJadwal, jadwalkan, setStatus } from "../actions";

export const dynamic = "force-dynamic";

function Answers({ groups }: { groups: Awaited<ReturnType<typeof getAnswers>> }) {
  if (!groups.length) return <p className="text-sm text-gray-600">Belum diisi.</p>;
  return <div className="space-y-4">{groups.map((g) => (
    <div key={g.section}><p className="mb-2 text-xs font-semibold uppercase text-gray-500">{g.section}</p>
      <dl className="grid gap-x-6 gap-y-3 [overflow-wrap:anywhere] sm:grid-cols-2">{g.items.map((it, i) => (
        <div key={i}><dt className="text-xs text-gray-500">{it.label}</dt><dd className="whitespace-pre-wrap text-sm">{it.value}</dd></div>))}</dl></div>))}</div>;
}

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ activation?: string }> }) {
  await requireRole(["karyawan"], "/admin/pendaftaran");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [reg] = await db.select().from(registrationSK).where(eq(registrationSK.id, id));
  if (!reg) notFound();

  const [parents, kids, refs, ivs, interviewers, absen, templates] = await Promise.all([
    db.select().from(registrationSKParents).where(eq(registrationSKParents.registrationSKID, id)),
    db.select().from(registrationSKChildren).where(eq(registrationSKChildren.registrationSKID, id)).orderBy(asc(registrationSKChildren.noChild)),
    db.select().from(registrationSKReference).where(eq(registrationSKReference.registrationSKID, id)).orderBy(asc(registrationSKReference.noReference)),
    db.select({ iv: interviewSchedule, pw: authAccount.name }).from(interviewSchedule).innerJoin(authAccount, eq(authAccount.id, interviewSchedule.interviewerId))
      .where(eq(interviewSchedule.registrationSKID, id)).orderBy(asc(interviewSchedule.scheduledAt)),
    db.select({ id: authAccount.id, name: authAccount.name }).from(authAccount).where(interviewerAccess()).orderBy(asc(authAccount.name)),
    db.select({ title: attendanceSession.title, at: attendanceSession.startsAt, hadir: attendanceRecord.hadir }).from(attendanceRecord)
      .innerJoin(attendanceSession, eq(attendanceSession.id, attendanceRecord.sessionId)).where(eq(attendanceRecord.registrationSKID, id)).orderBy(asc(attendanceSession.startsAt)),
    loadWaTemplates(),
  ]);
  const link = await applicationOwner(db, id);
  const daftar = await getAnswers("registration_sk", id);
  const [du] = await db.select().from(daftarUlang).where(eq(daftarUlang.registrationSKID, id));
  const duLink = link ? appUrl() + registrationHome : `${appUrl()}/daftar-ulang/${du?.token}`;
  const query = await searchParams;
  const issue = query.activation;
  const ortu: [string, string | null, string | null][] = [["Ayah", reg.fullNameHusband, reg.hpHusband], ["Ibu", reg.fullNameWife, reg.hpWife]];
  const ansP = await Promise.all(parents.map((p) => getAnswers("parents", p.id, p.answers as Record<string, unknown> | null)));
  const ansR = await Promise.all(refs.map((r) => getAnswers("reference", r.id, r.answers as Record<string, unknown> | null)));
  const pasangan = `${reg.fullNameHusband ?? "-"} & ${reg.fullNameWife ?? "-"}`;

  const penerima = [
    ...parents.map((p) => ({ key: p.id, siapa: `${p.parentsRole === "suami" ? "Suami" : "Istri"} – ${p.fullNameParents}`, hp: p.hpParents, token: p.token, isFill: p.isFill,
      name: p.fullNameParents ?? "", action: "individu" as const })),
    ...refs.map((r) => ({ key: r.id, siapa: `Referensi ${r.noReference} – ${r.fullNameReference}`, hp: r.hpReference, token: r.token, isFill: r.isFill,
      name: r.fullNameReference ?? "", action: "referensi" as const })),
  ];
  const info: [string, string | null][] = [["Suami", `${reg.fullNameHusband ?? "-"} · ${reg.hpHusband ?? ""}`], ["Istri", `${reg.fullNameWife ?? "-"} · ${reg.hpWife ?? ""}`],
    ["Tanggal menikah", reg.marriageDate], ["SK", reg.pilihSK], ["Periode", reg.periode], ["Visi Misi", reg.visiMisi], ["Pembayaran", reg.payment], ["Alamat", reg.address]];

  const orderedChildren = sortRows(kids, query, {
    nama: r => r.fullNameChild,
    lahir: r => r.birthday,
    gender: r => r.gender,
    terdaftar: r => r.isRegister,
  }, "anak");
  const orderedRecipients = sortRows(penerima, query, {
    nama: r => r.siapa,
    status: r => r.isFill,
  }, "penerima");
  const orderedInterviews = sortRows(ivs, query, {
    tanggal: r => r.iv.scheduledAt,
    petugas: r => r.pw,
    lokasi: r => r.iv.mode === "online" ? "Online" : r.iv.location ?? "Onsite",
    status: r => r.iv.status,
    rekomendasi: r => r.iv.recommendation,
    catatan: r => r.iv.notes,
  }, "wawancara");
  const orderedAttendance = sortRows(absen, query, {
    judul: r => r.title,
    tanggal: r => r.at,
    hadir: r => r.hadir,
  }, "kehadiran");

  return (
    <>
      <PageTitle title={pasangan} crumbs={[["Pendaftaran", "/admin/pendaftaran"]]} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="min-w-0 lg:col-span-2 space-y-6">
          <Card title="Ringkasan" action={<Badge v={reg.status} />}>
            <dl className="grid gap-4 text-sm [overflow-wrap:anywhere] sm:grid-cols-2">
              {info.map(([k, v]) => <div key={k}><dt className="text-xs text-gray-500">{k}</dt><dd>{v || "-"}</dd></div>)}
              {reg.paymentProof && <div><dt className="text-xs text-gray-500">Bukti bayar</dt><dd><a className={detailLinkCls} href={`/api/files/${reg.paymentProof}`} target="_blank" rel="noreferrer">Lihat file</a></dd></div>}
            </dl>
          </Card>
          <Card title={`Anak (${kids.length})`}>
            <Table sort={{ query, fields: ["nama","lahir","gender","terdaftar"], scope: "anak" }} head={["Nama", "Tgl lahir", "Jenis kelamin", "Didaftarkan"]}>
              {orderedChildren.map((k) => <tr key={k.id}><Td>{k.fullNameChild}</Td><Td>{k.birthday}</Td><Td>{k.gender}</Td><Td>{k.isRegister ? "Ya" : "Tidak"}</Td></tr>)}
            </Table>
          </Card>
          <Card title="Form Pendaftaran"><Answers groups={daftar} /></Card>
          {parents.map((p, i) => <Card key={p.id} title={`Form ${p.parentsRole === "suami" ? "Suami" : "Istri"}`} action={<Badge v={p.isFill ? "selesai" : "baru"} />}><Answers groups={ansP[i]} /></Card>)}
          {refs.map((r, i) => <Card key={r.id} title={`Referensi ${r.noReference ?? i + 1}: ${r.fullNameReference ?? ""}`} action={<Badge v={r.isFill ? "selesai" : "baru"} />}>
            <p className="mb-3 text-sm text-gray-500">{r.relationshipReference} · {r.hpReference}</p><Answers groups={ansR[i]} /></Card>)}
        </div>

        <div className="space-y-6">
          <Card title="Keputusan" action={<Badge v={reg.status} />}>
            {issue === "state" && (reg.status !== "diterima" || !du) && <p role="alert" className="mb-3 text-sm text-red-700">Status atau data pendaftaran telah berubah. Periksa status terakhir sebelum melanjutkan.</p>}
            <form action={setStatus} className="flex flex-wrap gap-2">
              <input type="hidden" name="registrationId" value={id} />
              <button name="status" value="diterima" className={btnCls}>Terima</button>
              <button name="status" value="ditolak" className={btnDanger}>Tolak</button>
              {reg.status !== "diajukan" && <button name="status" value="diajukan" className={btnGhost}>Reset</button>}
            </form>
          </Card>

          {reg.status === "diterima" && (
            <Card title="Daftar Ulang" action={du ? <Badge v={du.status} /> : undefined}>
              {!du ? (
                <form action={buatDU}><input type="hidden" name="id" value={id} />
                  <p className="mb-3 text-sm text-gray-500">{link ? "Hanya pengaju di portal Member yang dapat melengkapi data anak." : "Form terisi otomatis dari data pendaftaran. Cukup diisi Ayah atau Ibu."}</p>
                  <button className={`${btnCls} w-full`}>Buat form daftar ulang</button></form>
              ) : (
                <div className="space-y-3 text-sm">
                  {du.status !== "aktif" && <CopyFamilyLink path={duLink} />}
                  {du.status !== "aktif" && ortu.map(([siapa, nama, hp]) => {
                    const wa = waLink(hp, renderTemplate(templates.daftar_ulang, {
                      nama: nama ?? "", tautan: duLink,
                    }));
                    return (
                      <div key={siapa} className="flex items-center justify-between gap-2">
                        <span>{siapa} – {nama ?? "-"}</span>
                        {wa ? <a href={wa} target="_blank" rel="noreferrer" className={btnGhost}>Kirim WA</a>
                          : <span className="text-xs text-gray-600">No. HP kosong</span>}
                      </div>);
                  })}
                  <ActivationPanel query={query} du={du} origin="detail" issue={issue} />
                </div>)}
            </Card>)}

          <Card title="Kirim link form via WA">
            {penerima.length > 1 && <SortMenu query={query} fields={[["nama", "Penerima"], ["status", "Status"]]} scope="penerima" />}
            {!penerima.length ? <p className="text-sm text-gray-600">Pendaftar memilih menunda / tidak lanjut, jadi tidak ada link form.</p> : (
              <ul className="space-y-3">{orderedRecipients.map((p) => {
                const wa = waLink(p.hp, renderTemplate(templates[p.action], {
                  nama: p.name, pasangan, tautan: link && p.action === "individu" ? appUrl() + registrationHome + "?individu=" + p.key : `${appUrl()}/isi/${p.token}`,
                }));
                return (
                  <li key={p.key} className="flex items-center justify-between gap-2 text-sm">
                    <span>{p.siapa}<br /><Badge v={p.isFill ? "selesai" : "baru"} /></span>
                    {wa ? <a href={wa} target="_blank" rel="noreferrer" className={btnGhost}>Kirim WA</a>
                      : <span className="text-xs text-gray-600">No. HP kosong</span>}
                  </li>);
              })}</ul>)}
          </Card>

          <Card title="Wawancara">
            {ivs.length > 1 && <SortMenu query={query} fields={[["tanggal", "Tanggal"], ["petugas", "Pewawancara"], ["lokasi", "Lokasi"], ["status", "Status"], ["rekomendasi", "Rekomendasi"], ["catatan", "Catatan"]]} scope="wawancara" />}
            <ul className="mb-4 space-y-3">{orderedInterviews.map(({ iv, pw }) => (
              <li key={iv.id} className="rounded-lg border border-gray-200 p-3 text-sm">
                <div className="flex justify-between"><b>{fmtTgl(iv.scheduledAt)}</b><Badge v={iv.status} /></div>
                <p className="text-gray-600">{pw} · {iv.mode === "online" ? "Online" : iv.location ?? "Onsite"}</p>
                {iv.recommendation && <p className="mt-1">Rekomendasi: <Badge v={iv.recommendation} /></p>}
                {iv.notes && <p className="mt-1 whitespace-pre-wrap text-gray-600">{iv.notes}</p>}
                {iv.status === "terjadwal" && <form action={batalkanJadwal} className="mt-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="ivId" value={iv.id} /><button className={btnDanger}>Batalkan</button></form>}
              </li>))}</ul>
            <form action={jadwalkan} className="space-y-3 border-t border-gray-200 pt-4">
              <input type="hidden" name="id" value={id} />
              <FieldLabel label="Pewawancara">
                <select name="interviewerId" required className={inputCls} defaultValue=""><option value="" disabled>Pilih pewawancara</option>
                  {interviewers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
              </FieldLabel>
              <FieldLabel label="Tanggal dan waktu wawancara">
                <input type="datetime-local" name="scheduledAt" required className={inputCls} />
              </FieldLabel>
              <FieldLabel label="Mode wawancara">
                <select name="mode" className={inputCls}><option value="onsite">Onsite</option><option value="online">Online</option></select>
              </FieldLabel>
              <FieldLabel label="Tempat (onsite)">
                <input name="location" className={inputCls} />
              </FieldLabel>
              <FieldLabel label="Tautan pertemuan (online)">
                <input name="meetingLink" className={inputCls} />
              </FieldLabel>
              <button className={`${btnCls} w-full`}>Jadwalkan</button>
            </form>
          </Card>

          <Card title="Kehadiran">
            {absen.length > 1 && <SortMenu query={query} fields={[["judul", "Pertemuan"], ["tanggal", "Tanggal"], ["hadir", "Kehadiran"]]} scope="kehadiran" />}
            {absen.length ? <ul className="space-y-2 text-sm">{orderedAttendance.map((a, i) => (
              <li key={i} className="flex justify-between"><span>{a.title}<br /><span className="text-xs text-gray-500">{fmtTgl(a.at)}</span></span><Badge v={a.hadir ? "selesai" : "batal"} /></li>))}</ul>
              : <p className="text-sm text-gray-600">Belum ada data.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
