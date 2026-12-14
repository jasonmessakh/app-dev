"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

function formTab(href: string) {
  const path = href.split("?")[0];
  if (path === "/pendaftaran") return { label: "Pendaftaran", href };
  if (/^\/isi\/[a-f\d-]+$/i.test(path)) return { label: "Formulir pribadi", href };
  if (/^\/daftar-ulang\/[a-f\d-]+$/i.test(path)) return { label: "Daftar ulang", href };
  return { label: "Visi Misi", href: "/visi-misi" };
}

export function BottomNav() {
  const path = usePathname();
  const query = useSearchParams().toString();
  const help = path === "/bantuan";
  const done = path === "/terima-kasih";
  const [previous, setPrevious] = useState("/visi-misi");
  const current = path + (query ? "?" + query : "");
  useEffect(() => {
    if (help) setPrevious(sessionStorage.getItem("sk-form-tab") || "/visi-misi");
    else if (!done) {
      const href = formTab(current).href;
      sessionStorage.setItem("sk-form-tab", href);
      setPrevious(href);
    } else {
      const href = ["pendaftaran", "selesai"].includes(new URLSearchParams(query).get("f") || "") ? "/pendaftaran" : "/visi-misi";
      sessionStorage.setItem("sk-form-tab", href);
      setPrevious(href);
    }
  }, [help, done, current, query]);
  const form = formTab(help || done ? previous : current);
  return <nav aria-label="Menu keluarga" className="safe-bottom sticky bottom-0 z-20 grid grid-cols-2 border-t border-line bg-white">
    {[form, { label: "Bantuan", href: "/bantuan" }].map(tab => {
      const active = help === (tab.href === "/bantuan");
      return <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined}
        className={`py-3 text-center text-sm font-semibold ${active ? "border-t-2 border-accent text-accent" : "text-muted"}`}>{tab.label}</Link>;
    })}
  </nav>;
}
