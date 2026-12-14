"use client";
import { usePathname, useSearchParams } from "next/navigation";

export function AdminMobileMenu({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const query = useSearchParams().toString();
  return <details key={path + "?" + query} className="mr-auto lg:hidden">
    <summary className="cursor-pointer rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100">Menu</summary>
    <div className="absolute inset-x-0 top-full max-h-[75dvh] overflow-auto border-b bg-white p-4">{children}</div>
  </details>;
}
