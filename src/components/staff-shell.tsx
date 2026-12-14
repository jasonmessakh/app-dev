import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { canManageSk, canUseAdminPortal, portalRoleLabels } from "@/lib/portal-roles";
import { logoutAdmin } from "@/app/(staff)/login/actions";
import { AdminMobileMenu } from "./admin-mobile-menu";
import { StaffNavigation, type NavGroup } from "./staff-navigation";
import { LogoutButton } from "./logout-button";

export default async function StaffShell({ children, passwordPage = false }: { children: React.ReactNode; passwordPage?: boolean }) {
  const u = await getCurrentUser();
  if (!u) redirect("/masuk/admin");
  if (u.mustChangePassword && !passwordPage) redirect("/password?portal=admin");
  if (!canUseAdminPortal(u)) redirect("/masuk/admin?e=akses");
  const admin = isAdmin(u);
  const bpe = canManageSk(u);
  const codes = u.roleCodes;
  const home = "/admin/home";
  const groups: NavGroup[] = [];
  if (bpe) groups.push({ module: "sk", label: "Pendaftaran SK", items: [
    ["Dashboard SK", "/admin"], ["Visi Misi", "/admin/visi-misi"], ["Pendaftaran", "/admin/pendaftaran"],
    ["Absensi", "/admin/absensi"], ["Daftar ulang", "/admin/daftar-ulang"], ["Persembahan", "/admin/persembahan"],
    ...(admin ? [["Catatan wawancara", "/admin/wawancara"], ["Pilihan formulir", "/admin/setting"], ["Form Builder", "/admin/setting/form"]] as [string,string][] : []),
  ] });
  if (bpe) groups.push({ module: "attendance", label: "Absensi Anggota SK", items: [["Laporan semester", "/admin/absensi-anggota"]] });
  if (bpe) groups.push({ module: "group", label: "Manajemen Grup", items: [["Daftar Grup", "/admin/group"], ["Tipe Grup", "/admin/group/tipe"]] });
  if (admin) groups.push(
    { module: "meetings", label: "Pertemuan", items: [["Daftar pertemuan", "/admin/pertemuan"], ["QR kehadiran", "/admin/pertemuan/qr"]] },
    { module: "bor", label: "BOR", items: [["Kelola BOR", "/admin/bor"]] },
  );
  if (codes.includes("hrd")) groups.push({ module: "hr", label: "Kepegawaian", items: [["Ruang Admin HRD", "/admin/hrd"]] });
  if (codes.includes("superadmin")) groups.push({ module: "hr", label: "Pengaturan cuti", items: [
    ["Kebijakan cuti", "/hr/admin/policy"], ["Kalender kerja", "/hr/admin/calendar"],
    ["Cuti wajib", "/hr/admin/mandatory"], ["Jenis pengajuan", "/hr/admin/types"], ["Audit HR", "/hr/admin/audit"],
  ] });
  if (admin) groups.push({ module: "accounts", label: "Pengaturan aplikasi", items: [["Akun & Peran", "/admin/akun"], ["Pengaturan", "/admin/pengaturan"]] });
  const menu = !u.mustChangePassword && <StaffNavigation groups={groups} home={home} contextual={true} />;
  return <div className="staff-shell flex min-h-screen bg-gray-50 font-sans text-gray-800">
    <aside className="fixed inset-y-0 left-0 hidden w-72 overflow-y-auto border-r border-gray-200 bg-white px-5 py-6 lg:block">
      <Link href={home} className="flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-gray-100">
        <img src="/icons/logo-mark.png" alt="" className="h-9 w-9 object-contain" /><span className="text-lg font-semibold">Eunike SuperApp</span>
      </Link>{menu}
    </aside>
    <div className="flex min-w-0 flex-1 flex-col lg:ml-72">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-end gap-4 border-b border-gray-200 bg-white px-3 sm:px-8">
        {menu && <AdminMobileMenu>{menu}</AdminMobileMenu>}
        <div className="hidden text-right sm:block"><p className="text-sm font-medium">{u.name}</p>
          <p className="text-xs text-gray-500">{[...u.roles.filter(r => r === "admin" || r === "karyawan").map(r => portalRoleLabels[r]), ...(codes.includes("hrd") ? ["Admin HRD"] : [])].join(", ")}</p></div>
        {!u.mustChangePassword && <Link href="/password?portal=admin" className="admin-text-action">Ganti kata sandi</Link>}
        <LogoutButton action={logoutAdmin} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50" />
      </header>
      <main className="mx-auto w-full max-w-screen-2xl p-4 lg:p-8">{children}</main>
    </div>
  </div>;
}
