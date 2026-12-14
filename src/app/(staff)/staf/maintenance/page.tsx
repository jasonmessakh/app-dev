import Link from "next/link";
import { requireRole } from "../../../../lib/auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  await requireRole(["interviewer", "karyawan"], "/staf");
  const { f = "Fitur ini" } = await searchParams;
  return (
    <div className="card mt-10 space-y-3 text-center">
      <p className="text-5xl">🛠️</p>
      <h1 className="text-2xl font-bold">Under maintenance</h1>
      <p className="text-muted">{f} sedang kami siapkan dan akan segera hadir.</p>
      <Link href="/staf" className="btn mt-2">Kembali ke Dashboard</Link>
    </div>
  );
}
