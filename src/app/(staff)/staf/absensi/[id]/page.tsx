import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { attendanceRoster } from "@/lib/attendance";
import { simpanAbsen } from "@/app/admin/absensi/actions";
import { fmtTgl } from "@/lib/wa";

export default async function Session({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ hasil?: string }>;
}) {
  const { id } = await params;
  const user = await requireRole(["karyawan"], `/staf/absensi/${id}`);
  if (!user.roles.includes("karyawan")) redirect("/portal");
  const roster = await attendanceRoster(id);
  if (!roster) notFound();
  const { session, people } = roster;
  const { hasil } = await searchParams;
  return <section>
    <Link className="text-sm font-bold underline" href="/staf/absensi">Daftar sesi</Link>
    <h1 className="mt-3 text-3xl">{session.title}</h1>
    <p className="mb-5 text-sm text-muted">{fmtTgl(session.startsAt)} WIB · {session.sk || "Semua cabang SK"}</p>
    {hasil === "tersimpan" && <p role="status" className="mb-3 rounded-xl bg-lavender/40 p-3">Absensi tersimpan.</p>}
    <form action={simpanAbsen} className="space-y-3">
      <input type="hidden" name="surface" value="mobile" /><input type="hidden" name="sessionId" value={id} />
      {people.map(row => <label key={row.id} className="card flex items-center gap-3">
        <input type="hidden" name="reg" value={row.id} />
        <input type="hidden" name={`initial_${row.id}`} value={row.hadir ? "on" : "off"} />
        <input aria-label={`Hadir: ${row.suami || ""} & ${row.istri || ""}`} type="checkbox" name={`hadir_${row.id}`} defaultChecked={Boolean(row.hadir)} className="size-5 shrink-0 accent-brand" />
        <span><strong className="block">{row.suami} &amp; {row.istri}</strong><small>{row.sk}</small></span>
      </label>)}
      {people.length ? <button className="btn w-full">Simpan absensi</button> : <p className="card">Belum ada calon SK untuk sesi ini.</p>}
    </form>
  </section>;
}
