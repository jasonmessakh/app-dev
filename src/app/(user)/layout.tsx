import { redirect } from "next/navigation";
import { BrandShell } from "@/components/brand-shell";
import { BottomNav } from "@/components/bottom-nav";
import { currentPortalEntrance, getCurrentUser } from "@/lib/auth";
import { canUseAdminPortal } from "@/lib/portal-roles";

export const dynamic = "force-dynamic";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user) {
    const portal = await currentPortalEntrance();
    if (user.mustChangePassword) redirect("/password?portal=" + portal);
    redirect(portal === "admin" && canUseAdminPortal(user) ? "/admin/home" : "/portal");
  }
  return <BrandShell footer={<BottomNav />}>{children}</BrandShell>;
}
