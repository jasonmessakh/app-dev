import { currentPortalEntrance, getCurrentUser } from "@/lib/auth";
import { canUseAdminPortal } from "@/lib/portal-roles";
import { redirect } from "next/navigation";
import ActionForm from "@/hr/components/action-form";
import { Field } from "@/hr/components/fields";
import { passwordAction } from "@/hr/actions/auth";
import { BrandShell } from "@/components/brand-shell";
import { MobileShell } from "@/components/mobile-shell";
import { LogoutButton } from "@/components/logout-button";
import { logout } from "@/app/(staff)/login/actions";
import StaffShell from "@/components/staff-shell";
import { Card } from "@/app/admin/ui";

export default async function Password({ searchParams }: { searchParams: Promise<{ portal?: string }> }) {
  const request = (await searchParams).portal ?? await currentPortalEntrance();
  const entrance = request === "admin" || request === "staff" ? request : "member";
  const user = await getCurrentUser();
  if (!user) redirect(`/masuk/${entrance}?next=/password`);
  const admin = entrance === "admin" && canUseAdminPortal(user);
  const destination = admin || entrance === "staff" ? entrance : "member";
  const fields = admin ? undefined : "input";
  const form = <div className="max-w-lg">
    <h1 className={admin ? "mb-3 text-2xl font-bold" : "mb-3 text-2xl font-bold text-brand"}>Ganti kata sandi</h1>
    <p className="mb-6 text-sm">Gunakan 12 sampai 256 karakter. Setelah disimpan, masuk kembali dengan kata sandi baru.</p>
    <ActionForm submitVariant={admin ? "default" : "brand"} action={passwordAction} label="Simpan dan masuk ulang" redirectTo={`/masuk/${destination}`}>
      <Field label="Kata sandi saat ini" name="old" type="password" required className={fields} autoComplete="current-password" maxLength={256} />
      <Field label="Kata sandi baru" name="password" type="password" required minLength={12} maxLength={256} className={fields} autoComplete="new-password" />
      <Field label="Ulangi kata sandi baru" name="confirm" type="password" required minLength={12} maxLength={256} className={fields} autoComplete="new-password" />
    </ActionForm>
  </div>;
  if (admin) return <StaffShell passwordPage><Card>{form}</Card></StaffShell>;
  if (user.mustChangePassword) return <BrandShell home={`/masuk/${destination}`} actions={<LogoutButton action={logout} className="font-semibold text-brand underline" />}><section className="card">{form}</section></BrandShell>;
  return <MobileShell active="profil"><section className="card border border-line">{form}</section></MobileShell>;
}
