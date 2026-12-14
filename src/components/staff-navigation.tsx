"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export type NavItem = [label: string, href: string];
export type NavGroup = {
  module: "sk" | "hr" | "accounts" | "attendance" | "group" | "meetings" | "bor";
  label: string;
  items: NavItem[];
};

function within(path: string, root: string) {
  return path === root || path.startsWith(root + "/");
}

function moduleAt(path: string): NavGroup["module"] | null {
  if (within(path, "/admin/pertemuan")) return "meetings";
  if (within(path, "/admin/bor")) return "bor";
  if (within(path, "/admin/group")) return "group";
  if (within(path, "/admin/absensi-anggota")) return "attendance";
  if (within(path, "/admin/pengaturan") || within(path, "/admin/akun")) return "accounts";
  if (within(path, "/admin/keluarga") || within(path, "/admin/kalender")) return null;
  if (within(path, "/admin/hrd") || within(path, "/hr")) return "hr";
  if (within(path, "/wawancara")) return "sk";
  if (within(path, "/admin") && path !== "/admin/home" && path !== "/admin/maintenance") return "sk";
  return null;
}

export function StaffNavigation({ groups, contextual, home }: {
  groups: NavGroup[];
  contextual: boolean;
  home: string;
}) {
  const path = usePathname();
  const feature = useSearchParams().get("f");
  const picker = path === "/admin/home" || path === "/staf";
  const activeModule = moduleAt(path);
  const sections = contextual
    ? groups.filter(group => group.module === activeModule || (picker && group.module === "accounts"))
    : groups;
  const maintenance = contextual && (path === "/admin/maintenance" || path === "/staf/maintenance")
    && feature && ["Konseling", "Group", "Profil"].includes(feature) ? feature : null;
  const currentHref = sections.flatMap(section => section.items)
    .map(([, href]) => href).filter(href => within(path, href))
    .sort((a, b) => b.length - a.length)[0];

  function section(label: string, items: NavItem[], active?: string) {
    return <nav aria-label={label} key={label} className="mt-5">
      <p className="px-3 text-xs font-medium uppercase text-gray-500">{label}</p>
      <div className="mt-1 space-y-1">{items.map(([name, href]) => {
        const selected = href === active;
        return <Link key={href} href={href} aria-current={selected ? (href === path || maintenance ? "page" : "location") : undefined}
          className={`block rounded-lg px-3 py-2 text-sm font-medium ${selected
            ? "bg-blue-50 text-blue-700" : "text-gray-700 hover:bg-blue-50 hover:text-blue-700"}`}>{name}</Link>;
      })}</div>
    </nav>;
  }
  const pickerLabel = contextual && !picker ? "Ganti modul" : "Pilih modul";
  const statusHref = path + "?f=" + encodeURIComponent(maintenance ?? "");
  return <>
    {section("Portal", [[pickerLabel, home], ["Kalender", "/admin/kalender"]], path === home || path === "/admin/kalender" ? path : undefined)}
    {sections.map(group => section(group.label, group.items, currentHref))}
    {maintenance && section(maintenance, [["Status modul", statusHref]], statusHref)}
  </>;
}
