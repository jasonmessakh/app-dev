import type { SortQuery } from "@/lib/admin-sort";
import { InterviewDetail } from "@/components/interview/detail";

export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SortQuery> }) {
  const { id } = await params;
  return <InterviewDetail id={id} desktop query={await searchParams} />;
}
