import { redirect } from "next/navigation";

export default async function Page({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const { year } = await searchParams;
  redirect(year ? "/admin/hrd?" + new URLSearchParams({ year }) : "/admin/hrd");
}
