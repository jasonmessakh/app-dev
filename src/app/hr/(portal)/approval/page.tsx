import Link from "next/link";
import { redirect } from "next/navigation";
import { pageUser } from "@/hr/auth";
import { isPortalReviewer, supervisorHistory, reviewQueue } from "@/hr/queries";
import RequestList from "@/hr/components/request-list";
import { RequestPagination, requestedPage } from "@/hr/components/request-pagination";

export const metadata = { title: "Persetujuan tim" };

export default async function Page({ searchParams }: {
  searchParams: Promise<{ page?: string | string[]; view?: string }>;
}) {
  const actor = await pageUser();
  if (!isPortalReviewer(actor)) redirect("/hr");
  const { page, view } = await searchParams;
  const supervisor = actor.roles.includes("ATASAN_1");

  // Keep access to the supervisor's older assigned requests as well as the live queue.
  if (view === "riwayat" && supervisor) {
    const history = await supervisorHistory(actor, requestedPage(page));
    return (
      <>
        <Link className="mb-3 inline-flex text-sm font-bold text-blue-700" href="/hr/approval">← Persetujuan tim</Link>
        <h1 className="mb-2 text-2xl">Riwayat penugasan saya</h1>
        <p className="mb-5 text-sm text-gray-600">Untuk mengoreksi izin 2 atau 4 jam, buka permohonan yang telah Anda setujui.</p>
        <RequestList items={history.items} />
        <RequestPagination path="/hr/approval?view=riwayat" page={history.page} pageCount={history.pageCount} />
      </>
    );
  }

  const queue = await reviewQueue(actor, requestedPage(page));
  return (
    <>
      <Link className="mb-3 inline-flex text-sm font-bold text-blue-700" href="/hr">← Cuti, Sakit, dan Izin</Link>
      <h1 className="mb-2 text-2xl">Persetujuan tim</h1>
      <p className="mb-5 text-sm text-gray-600">
        {queue.total ? `${queue.total} permohonan menunggu keputusan Anda.` : "Tidak ada permohonan yang menunggu keputusan Anda."}
      </p>
      {queue.items.length > 0 && <RequestList items={queue.items} />}
      <RequestPagination path="/hr/approval" page={queue.page} pageCount={queue.pageCount} />
      {supervisor && (
        <Link className="mt-4 inline-flex py-2 text-sm font-bold text-blue-700" href="/hr/approval?view=riwayat">
          Riwayat penugasan saya
        </Link>
      )}
    </>
  );
}
