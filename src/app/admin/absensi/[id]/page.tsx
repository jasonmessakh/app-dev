import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import { notFound } from "next/navigation";
import { attendanceRoster } from "@/lib/attendance";
import { fmtTgl } from "../../../../lib/wa";
import { btnCls, btnDanger, Card, PageTitle, Table, Td } from "../../ui";
import { hapusSesi, simpanAbsen } from "../actions";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SortQuery> }) {
  await requireRole(["karyawan"], "/admin/absensi");
  const { id } = await params;
  const query = await searchParams;
  const roster = await attendanceRoster(id);
  if (!roster) notFound();
  const { session: s, people: calon } = roster;

  const ordered = sortRows(calon, query, {
    pasangan: r => [r.suami, r.istri].filter(Boolean).join(" "),
    sk: r => r.sk,
  });

  return (
    <>
      <PageTitle title={s.title} crumbs={[["Absensi", "/admin/absensi"]]} />
      <Card title={`${fmtTgl(s.startsAt)} · ${s.location ?? "-"} · ${s.sk ?? "Semua SK"}`}
        action={<form action={hapusSesi}><input type="hidden" name="id" value={id} /><button className={btnDanger}>Hapus sesi</button></form>}>
        <form action={simpanAbsen}>
          <input type="hidden" name="sessionId" value={id} />
          <Table sort={{ query, fields: [null, "pasangan", "sk"] }} head={["Hadir", "Pasangan", "SK"]}>
            {ordered.map((c) => (
              <tr key={c.id}>
                <Td><input type="hidden" name={`initial_${c.id}`} value={c.hadir ? "on" : "off"} /><input type="hidden" name="reg" value={c.id} /><input type="checkbox" aria-label={`Hadir untuk ${[c.suami, c.istri].filter(Boolean).join(" dan ") || "pasangan ini"}`} name={`hadir_${c.id}`} defaultChecked={Boolean(c.hadir)} className="h-5 w-5 accent-blue-600" /></Td>
                <Td className="font-medium">{c.suami} &amp; {c.istri}</Td><Td>{c.sk}</Td>
              </tr>))}
            {!calon.length && <tr><Td colSpan={3} className="text-gray-600">Belum ada calon SK yang melanjutkan pendaftaran.</Td></tr>}
          </Table>
          {calon.length > 0 && <button className={`${btnCls} mt-4`}>Simpan absensi</button>}
        </form>
      </Card>
    </>
  );
}
