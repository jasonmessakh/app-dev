import type { SortQuery } from "@/lib/admin-sort";
import { InterviewList } from "@/components/interview/list";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<SortQuery> }) {
  return <InterviewList desktop query={await searchParams} />;
}
