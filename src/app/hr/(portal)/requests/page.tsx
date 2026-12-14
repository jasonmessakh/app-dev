import Link from "next/link";
import { pageUser } from "@/hr/auth";
import { personalRequests } from "@/hr/queries";
import RequestList from "@/hr/components/request-list";
import { RequestPagination, requestedPage } from "@/hr/components/request-pagination";

export const metadata = { title: "Riwayat permohonan saya" };

export default async function Page({ searchParams }: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const actor = await pageUser();
  const { page } = await searchParams;
  const history = await personalRequests(actor, requestedPage(page));
  return (
    <>
      <Link className="mb-3 inline-flex text-sm font-bold text-blue-700" href="/hr">← Cuti, Sakit, dan Izin</Link>
      <h1 className="mb-2 text-2xl font-semibold">Riwayat permohonan saya</h1>
      <p className="mb-5 text-sm text-gray-600">
        Riwayat cuti, sakit, izin, dan penetapan cuti wajib.
      </p>
      <RequestList items={history.items} />
      <RequestPagination path="/hr/requests" page={history.page} pageCount={history.pageCount} />
    </>
  );
}
