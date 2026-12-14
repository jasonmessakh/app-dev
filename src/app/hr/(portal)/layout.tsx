import { pageUser } from "@/hr/auth";
import { MobileShell } from "@/components/mobile-shell";

export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  await pageUser();
  return <MobileShell>{children}</MobileShell>;
}
