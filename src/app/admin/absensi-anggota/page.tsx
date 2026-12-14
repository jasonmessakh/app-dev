import { SortMenu, SortLink } from "@/components/admin-sort";
import { readSort, sortRows, withDefaultSort, type SortQuery, type SortFields } from "@/lib/admin-sort";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { periodeDari } from "@/lib/periode";
import { countedMeetings, reportOptions } from "@/member-attendance/report-data";
import { attendanceText, parentAttendanceText, percentText, semesterReport, type SemesterMatrix, type FamilyAttendanceRow, type Cell } from "@/member-attendance/report";
import { btnCls, Card, inputCls, PageTitle, Table, Td } from "../ui";
import { ExportButton } from "./export-button";

const path = "/admin/absensi-anggota";
const labels: Record<Cell, string> = { Hadir: "H", "Tidak hadir": "T", "Belum dicatat": "?", "Di luar daftar": "—" };
const fixedCell = "sticky left-0 z-10 border-r bg-white px-3 py-2 text-left";
const dataCell = "border-b px-3 py-2 text-center";
const displayDate = (date: string) => new Date(date + "T00:00:00+07:00")
  .toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

export default async function ReportPage({ searchParams }: { searchParams: Promise<{group?: string; semester?: string; sesi?: string}> }) {
  await requireRole(["karyawan"], path);
  const params = await searchParams;
  const options = await reportOptions();
  const groups = new Map(options.map(o => [o.id, o.name]));
  const groupId = params.group ?? options[0]?.id;
  const groupName = groupId && groups.get(groupId);
  if (params.group && !groupName) notFound();
  const current = periodeDari();
  const semesters = [...new Set([current, ...options.map(o => o.semester)])].sort().reverse();
  const semester = params.semester ?? current;
  if (!semesters.includes(semester)) notFound();
  const meetings = groupId ? await countedMeetings(groupId, semester) : [];
  const report = semesterReport(meetings);
  const detail = meetings.find(m => m.id === params.sesi);
  if (params.sesi && !detail) notFound();
  const reportParams = new URLSearchParams({ group: groupId ?? "", semester });
  const active = readSort(params);
  if (active.key && (["nama","hadir","persentase","status"].includes(active.key) || meetings.some(m => m.id === active.key))) {
    reportParams.set("sort", active.key);
    reportParams.set("dir", active.dir);
  }
  const base = path + "?" + reportParams;

  return <div className="space-y-4">
    <PageTitle title="Laporan semester Absensi Anggota SK" home="/admin/home" homeLabel="Pilih modul" />
    {!groups.size ? <Card>Belum ada grup yang membuka sesi absensi anggota.</Card> : <>
      <Card>
        <form action={path} className="flex flex-wrap items-end gap-4">
          <label className="grid gap-1 text-sm font-semibold">Grup
            <select name="group" className={inputCls} defaultValue={groupId}>{[...groups].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">Semester
            <select name="semester" className={inputCls} defaultValue={semester}>{semesters.map(s => <option key={s} value={s}>{s.slice(0, 4)} · {s.endsWith("1") ? "Januari–Juni" : "Juli–Desember"}</option>)}</select>
          </label>
          <button className={btnCls}>Tampilkan</button>
        </form>
      </Card>
      {!meetings.length ? <Card>Belum ada pertemuan yang dihitung untuk {groupName} pada semester ini.</Card> :
      <>
        <Card title={groupName + " · " + semester} action={<ExportButton report={report} groupName={groupName!} semester={semester} />}>
          {meetings.length} pertemuan yang dihitung pada semester ini.
        </Card>
        {!!report.families.length && <FamilyTable rows={report.families} base={base} />}
        {report.sections.map(section => (
          <MatrixCard key={section.key} title={report.legacyOnly ? "Anggota" : groupName + " — " + section.label}
            matrix={section.matrix} params={params} base={base} />
        ))}
      </>}
      {detail && <section id="rincian"><Card title={`${displayDate(detail.date)} · Sesi ${detail.sequence}${detail.title ? " · " + detail.title : ""}`} action={<Link href={base} className="admin-text-action">Tutup rincian</Link>}>
        {detail.policy?.trackCompanions && <FamilyTable rows={report.families.filter(row => row.meetingId === detail.id)} />}
        <SortMenu query={params} fields={[["nama", "Nama"], ["hadir", "Kehadiran"], ["catatan", "Catatan / alasan"]]} scope="peserta" />
        {!detail.entries.length ? <p>Daftar peserta kosong.</p> : <ul className="divide-y">{sortRows(detail.entries, params, { nama: r => r.name, hadir: r => r.present, catatan: r => r.present ? r.note : r.reason }, "peserta").map(entry => <li key={entry.profileId} className="py-2 text-sm">
          <span className="font-semibold">{entry.name}</span>{entry.kind && <> · {roleLabels[entry.kind]}</>} · {attendanceText(entry.present)}
          {(entry.note || entry.reason) && <p className="mt-1 text-gray-600">{entry.present ? entry.note : entry.reason}</p>}
        </li>)}</ul>}
      </Card></section>}
    </>}
  </div>;
}

const roleLabels = { member: "Anggota", child: "Anak", teacher: "Guru", companion: "Pendamping", officer: "Pengurus" };

function FamilyTable({ rows, base }: { rows: FamilyAttendanceRow[]; base?: string }) {
  return <Card title="Kehadiran keluarga">
    <p className="mb-3 text-sm">{rows.filter(row => row.guest !== null).length} kunjungan pendamping lain. Setiap orang tua yang juga tercatat sebagai guru dihitung satu kali sesuai kebijakan pertemuan.</p>
    <Table head={["Pertemuan", "Anak", "Kehadiran anak", "Ayah", "Ibu", "Pendamping lain (hadir)"]}>
      {rows.map(row => <tr key={row.meetingId + row.childId}>
        <Td>{base ? <Link className="admin-text-action" href={base + "&sesi=" + row.meetingId + "#rincian"}>P{row.number}</Link> : <>P{row.number}</>} · {displayDate(row.date)}</Td>
        <Td>{row.child}</Td><Td>{row.status}</Td>
        {(["Ayah", "Ibu"] as const).map(role => <Td key={role}>{parentAttendanceText(row, role) || "—"}</Td>)}
        <Td>{row.guest ?? "—"}</Td>
      </tr>)}
      {!rows.length && <tr><Td colSpan={6}>Belum ada anak pada daftar pertemuan ini.</Td></tr>}
    </Table>
  </Card>;
}

function MatrixCard({ title, matrix, params, base }: {
  title: string; matrix: SemesterMatrix; params: SortQuery; base: string;
}) {
  const fields: SortFields<(typeof matrix.members)[number]> = {
    nama: r => r.name, hadir: r => r.present, persentase: r => r.ratio, status: r => r.label,
  };
  matrix.columns.forEach((column, index) => { fields[column.id] = member => member.cells[index]; });
  const matrixQuery = withDefaultSort(params, "nama", Object.keys(fields));
  const active = readSort(matrixQuery);
  const directionFor = (field: string) => field === active.key
    ? (active.dir === "desc" ? "descending" : "ascending") : undefined;
  const orderedMembers = sortRows(matrix.members, matrixQuery, fields);
  return <Card title={title}>
    <p className="mb-3 text-sm">{matrix.members.length} peserta · {matrix.columns.length} pertemuan yang dihitung</p>
    {matrix.incompleteCount > 0 && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{matrix.incompleteCount} pertemuan belum lengkap. Persentase peserta dalam bagian ini menunggu pencatatan pertemuan selesai.</p>}
    <div tabIndex={0} role="region" aria-label={"Matriks kehadiran semester " + title} className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">Rekap kehadiran per peserta dan per pertemuan {title}</caption>
        <thead><tr className="border-b bg-gray-50 text-slate-700">
          <th scope="col" aria-sort={directionFor("nama")} className={fixedCell}><SortLink query={matrixQuery} field="nama">Nama peserta</SortLink></th>
          {matrix.columns.map(c => <th key={c.id} className={dataCell} scope="col" aria-sort={directionFor(c.id)}>
            <Link href={base + "&sesi=" + c.id + "#rincian"} aria-label={`Rincian P${c.number}, ${displayDate(c.date)}, sesi ${c.sequence}`} className="admin-text-action">P{c.number}</Link>{" "}
            <SortLink query={matrixQuery} field={c.id}><span className="sr-only">Kehadiran P{c.number}</span></SortLink>
            {c.pending > 0 && <span className="block whitespace-nowrap text-xs font-normal text-amber-800">Belum lengkap</span>}
          </th>)}
          {[["hadir", "Hadir/Total"], ["persentase", "Persentase"], ["status", "Status"]].map(([field, label]) => (
            <th key={field} scope="col" aria-sort={directionFor(field)} className={dataCell}>
              <SortLink query={matrixQuery} field={field}>{label}</SortLink>
            </th>))}
        </tr></thead>
        <tbody>{orderedMembers.map(p => <tr key={p.id}>
          <th scope="row" className={fixedCell + " min-w-36 border-b font-medium"}>{p.name}</th>
          {p.cells.map((c, i) => <td key={matrix.columns[i].id} className={dataCell}><abbr title={c} className="no-underline">{labels[c]}</abbr></td>)}
          <td className={dataCell}>{p.present}/{p.eligible}</td><td className={dataCell}>{p.ratio === null ? "—" : <>
            {percentText(p.ratio)}<div aria-hidden="true" className="mt-1 h-2 min-w-16 overflow-hidden rounded bg-gray-100"><div className={"h-full " + (p.label === "Aman" ? "bg-green-600" : "bg-red-600")} style={{ width: (100 * p.ratio) + "%" }} /></div>
          </>}</td><td className={dataCell + " whitespace-nowrap"}>
            <span className={p.ratio === null ? "text-amber-800" : p.label === "Aman" ? "text-green-800" : "text-red-800"}>{p.label}</span>
          </td>
        </tr>)}</tbody>
        <tfoot className="bg-gray-50"><tr><th scope="row" className={fixedCell}>Jumlah hadir</th>{matrix.columns.map(c => <td key={c.id} className={dataCell}>{c.attended}</td>)}<td colSpan={3} /></tr>
          <tr><th scope="row" className={fixedCell}>Persentase hadir</th>{matrix.columns.map(c => <td key={c.id} className={dataCell}>{c.total && !c.pending ? percentText(c.attended / c.total) : "—"}</td>)}<td colSpan={3} /></tr></tfoot>
      </table>
    </div>
    <p className="mt-3 text-xs text-gray-600">H = hadir · T = tidak hadir · ? = belum dicatat · — = di luar daftar peserta atau persentase belum tersedia. Pilih nomor pertemuan untuk melihat rincian.</p>
  </Card>;
}
