import StaffShell from "@/components/staff-shell";
import { requireAdminPortal } from "@/lib/auth";
export const dynamic = "force-dynamic";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPortal();
  return <StaffShell>{children}</StaffShell>;
}
