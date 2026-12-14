import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { listAttendanceSessions } from "@/lib/attendance";
import { fmtTgl } from "@/lib/wa";

export default async function Attendance({ searchParams }: { searchParams: Promise<{ hasil?: string }> }) {
  const user = await requireRole(["karyawan"], "/staf/absensi");
  if (!user.roles.includes("karyawan")) redirect("/portal");
  const sessions = await listAttendanceSessions();
  const { hasil } = await searchParams;
  return <section>
    <h1 className="text-3xl">Absensi calon SK</h1>
    <p className="mb-4 text-sm text-muted">Pilih sesi untuk mencatat kehadiran keluarga.</p>
    {hasil === "berubah" && <p role="alert" className="card mb-3">Daftar hadir telah berubah. Buka kembali sesi yang akan diisi.</p>}
    <ul className="space-y-3">{sessions.map(session => <li key={session.id}>
      <Link href={`/staf/absensi/${session.id}`} className="card block">
        <small className="font-semibold text-brand">{fmtTgl(session.startsAt)} WIB</small>
        <h2 className="my-1 text-xl">{session.title}</h2><p className="text-sm">{[session.sk || "Semua cabang SK", session.location].filter(Boolean).join(" · ")}</p>
      </Link>
    </li>)}</ul>
    {!sessions.length && <p className="card">Belum ada sesi absensi calon SK.</p>}
  </section>;
}
