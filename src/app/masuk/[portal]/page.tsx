import { notFound, redirect } from "next/navigation";
import { switchPortal } from "@/app/(staff)/login/actions";
import { btnCls } from "@/app/admin/ui";
import { BrandShell } from "@/components/brand-shell";
import LoginForm from "@/components/login-form";
import { currentPortalEntrance, getCurrentUser } from "@/lib/auth";
import { canUseAdminPortal, isPortalEntrance, portalDestination } from "@/lib/portal-roles";

export default async function Page({ params, searchParams }: {
  params: Promise<{ portal: string }>;
  searchParams: Promise<{ next?: string; e?: string }>;
}) {
  const { portal } = await params;
  if (!isPortalEntrance(portal)) notFound();
  const { next, e } = await searchParams;
  const user = await getCurrentUser();
  const mayContinue = user && (portal !== "admin" || canUseAdminPortal(user));
  const destination = portalDestination(portal, next);
  if (mayContinue && !e && (await currentPortalEntrance()) === portal) {
    redirect(user.mustChangePassword ? "/password?portal=" + portal : destination);
  }
  const form = mayContinue && !e ? <div className="mx-auto max-w-sm space-y-5 py-8">
    <h1 className="text-2xl font-bold">Masuk {portal === "admin" ? "Admin" : portal === "staff" ? "Staff" : "Member"}</h1>
    <form action={switchPortal}>
      <input type="hidden" name="entrance" value={portal} />
      <input type="hidden" name="next" value={destination} />
      <button className={portal === "admin" ? btnCls : "btn"}>Lanjut sebagai {user.name}</button>
    </form>
    <details><summary className={portal === "admin" ? "admin-disclosure" : "cursor-pointer text-sm font-medium"}>Gunakan akun lain</summary>
      <LoginForm entrance={portal} next={next} />
    </details>
  </div> : <LoginForm entrance={portal} next={next} error={e ?? (user && !mayContinue ? "akses" : undefined)} />;
  if (portal !== "admin") return <BrandShell>{form}</BrandShell>;
  return <main className="staff-shell min-h-dvh bg-gray-50 p-6 font-sans text-gray-800">
    <div className="mx-auto max-w-sm pt-12"><img src="/brand/logo-horizontal.png" alt="Yayasan Eunike" width={140} /></div>{form}
  </main>;
}
