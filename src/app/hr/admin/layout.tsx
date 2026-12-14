import { pageUser } from "@/hr/auth";
import StaffShell from "@/components/staff-shell";
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  await pageUser("SUPERADMIN");
  return <StaffShell>{children}</StaffShell>;
}
