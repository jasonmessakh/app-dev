import { MobileIcon, MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { UpcomingAgenda } from "@/components/upcoming-agenda";
import { listManagedGroups } from "@/lib/member-attendance";
import { hasHrAssignment, hasMemberAssignment } from "@/lib/portal-roles";
import { actorFromSession } from "@/hr/auth";
import { hasHrPortalAccess, isPortalReviewer, reviewCount } from "@/hr/queries";
import { QuickLinks, type Shortcut } from "./quick-links";
import styles from "./home.module.css";
import { db } from "@/db";
import { memberHousehold } from "@/lib/sk-household";
import { hasBorAssignment } from "@/bor/service";

export const metadata = { title: "Beranda · Yayasan Eunike" };

export default async function Page({ searchParams }: { searchParams: Promise<{ hr?: string }> }) {
  const user = await requireMobileUser();
  const [{ hr }, employee, managed, canEnterBor, household] = await Promise.all([
    searchParams, actorFromSession(user), user.profileId ? listManagedGroups(user.profileId) : [],
    user.roles.includes("admin") || (user.profileId ? hasBorAssignment(user.profileId) : false),
    memberHousehold(db, user),
  ]);
  const bpe = user.roles.includes("karyawan");
  const interviewer = user.roles.includes("interviewer");
  const hrAccess = hasHrPortalAccess(employee);
  const member: Shortcut[] = [];
  if (hasMemberAssignment(user) || managed.length) {
    member.push(
      { label: "Kehadiran", icon: "kehadiran", href: managed.length ? "/portal/absensi-anggota" : "/portal/scan-qr" },
      { label: "Materi Kelas", icon: "materi" }, { label: "Pengumuman", icon: "pengumuman", href: "/portal/pengumuman" },
      { label: "Tugas", icon: "tugas" },
    );
    if (interviewer) member.push({ label: "Wawancara", icon: "wawancara", href: "/wawancara" });
    if (household) member.push({ label: "Pendaftaran Anak", icon: "parent", href: "/portal/pendaftaran-anak", wide: true });
    member.push({ label: "Laporan Absen", icon: "laporan", notice: "Laporan kehadiran pribadi belum tersedia." },
      { label: "Parent Control", icon: "parent", wide: true });
  }
  if (canEnterBor) member.push({ label: "BOR", icon: "laporan", href: "/portal/bor", wide: true });

  if (bpe) member.push({ label: "Absensi calon SK", icon: "kehadiran", href: "/staf/absensi", wide: true });

  const staff: Shortcut[] = [];
  if (user.roleCodes.includes("karyawan")) {
    if (hrAccess) staff.push({ label: "Cuti", icon: "cuti", href: "/hr", pending: isPortalReviewer(employee) ? await reviewCount(employee) : undefined });
    staff.push({ label: "Penilaian", icon: "penilaian" }, { label: "Tugas", icon: "tugas" },
      { label: "Kehadiran", icon: "kehadiran", notice: "Absensi staf belum tersedia." });
  }
  const date = new Date().toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "full" });
  return <MobileShell>
    <div className={styles.home}>
      <section className={`mobile-greeting-home ${styles.greeting}`}>
        <p>Selamat datang</p><h1>Halo,<br />{user.name}</h1>
        <div><MobileIcon name="kalender" /><span>{date}</span></div>
      </section>
      {(hr === "profil" || (!employee?.employee_id && hasHrAssignment(user))) && <p role="status">Data pegawai belum lengkap. Hubungi admin untuk melengkapi data kepegawaian.</p>}
      {hr === "akses" && <p role="status">Akses modul cuti belum diberikan pada akun ini.</p>}
      <UpcomingAgenda />
      <QuickLinks title="Member" items={member} />
      <QuickLinks title="Staf" items={staff} />
    </div>
  </MobileShell>;
}
