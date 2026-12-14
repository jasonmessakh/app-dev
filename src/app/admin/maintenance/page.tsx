import { redirect } from "next/navigation";
import Link from "next/link";
import { btnGhost, Card } from "../ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f = "Fitur ini" } = await searchParams;
  if (f === "Group") redirect("/admin/group");
  return (
    <Card>
      <div className="py-12 text-center">
        <p aria-hidden="true" className="text-5xl">🛠️</p>
        <h1 className="mt-4 text-xl font-semibold text-gray-800">{f} sedang dalam pengembangan</h1>
        <Link href="/admin/home" className={btnGhost + " mt-6"}>Kembali ke pilihan modul</Link>
      </div>
    </Card>
  );
}
