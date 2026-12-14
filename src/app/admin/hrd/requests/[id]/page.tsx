import { pageUser } from "@/hr/auth";
import type { SortQuery } from "@/lib/admin-sort";
import RequestDetail from "@/hr/components/request-detail";

export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SortQuery>;
}) {
  await pageUser("HRD");
  return <RequestDetail id={(await params).id} sortQuery={await searchParams} />;
}
