import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { isDesktopPath } from "@/lib/portal-roles";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; e?: string }> }) {
  const { next, e } = await searchParams;
  if (typeof next === "string" && next) {
    const entrance = isDesktopPath(next) ? "admin" : "member";
    redirect("/masuk/" + entrance + "?" + new URLSearchParams({ next, ...(e ? { e } : {}) }));
  }
  return <LoginForm error={e}/>;
}
