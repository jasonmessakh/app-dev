import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { currentPortalEntrance, getCurrentUser } from "@/lib/auth";
import { BrandShell } from "@/components/brand-shell";

const paths = {
  home: "M3 10.5 12 3l9 7.5M5 10v10h5v-6h4v6h5V10",
  kalender: "M4 7h16v14H4zM8 3v6m8-6v6M4 12h16",
  scan: "M4 7h3l1.8-3h6.4L17 7h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  pengumuman: "M4 10h4l10-5v14L8 14H4v-4Zm3 4 2 6h3l-2-5m11-5v4",
  profil: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2",
  wawancara: "M3 4h14v10H8l-5 4V4Zm6 13h7l5 4V9",
  absen: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6",
  cuti: "M4 6h16v15H4zM8 3v6m8-6v6M4 11h16m-9 5h5",
  pengajuan: "M6 3h8l4 4v14H6zM14 3v5h4m-9 5h6m-6 4h5",
  atasan: "M9 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM2 20v-2a4 4 0 0 1 8 0v2m3-6 3 3 6-7",
  sandi: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
} as const;

export type MobileIconName = keyof typeof paths;
export function MobileIcon({ name }: { name: MobileIconName }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-5"><path d={paths[name]} /></svg>;
}

export async function requireMobileUser(next = "/portal") {
  const user = await getCurrentUser();
  if (!user) redirect(`/masuk/${next.startsWith("/staf") ? "staff" : "member"}?next=${encodeURIComponent(next)}`);
  if (user.mustChangePassword) redirect(`/password?portal=${await currentPortalEntrance() ?? "member"}`);
  return user;
}

const navigation = [
  { key: "home", href: "/portal", label: "Home" },
  { key: "kalender", href: "/kalender", label: "Kalender" },
  { key: "scan", href: "/portal/scan-qr", label: "Scan QR" },
  { key: "pengumuman", href: "/portal/pengumuman", label: "Pengumuman" },
  { key: "profil", href: "/profil", label: "Profil" },
] as const;

export async function MobileShell({ children, active = "home" }: {
  children: ReactNode;
  active?: (typeof navigation)[number]["key"];
}) {
  const user = await requireMobileUser(navigation.find(n => n.key === active)!.href);
  return <BrandShell home="/portal" variant="mobile"
    actions={<Link href="/profil" className="mobile-avatar" aria-label="Buka profil">{user.name.trim().charAt(0).toUpperCase()}</Link>}
    footer={<nav aria-label="Navigasi utama" className="mobile-bottom safe-bottom">
      {navigation.map(item => <Link href={item.href} key={item.key} className={item.key === "scan" ? "mobile-scan-link" : undefined}
        aria-current={active === item.key ? "page" : undefined}>
        <span><MobileIcon name={item.key} /></span>{item.label}
      </Link>)}
    </nav>}>{children}</BrandShell>;
}
