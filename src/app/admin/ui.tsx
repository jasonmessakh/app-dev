import { SortLink } from "@/components/admin-sort";
import { readSort, type SortQuery } from "@/lib/admin-sort";
import Link from "next/link";

export const inputCls = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
export const btnCls = "inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700";
export const btnGhost = "inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50";
export const btnDanger = "inline-flex items-center justify-center rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700";

export const detailLinkCls = "relative inline-flex min-h-8 items-center rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 no-underline hover:border-gray-400 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
export const nameLinkCls = "-ml-2 inline-block max-w-full rounded-md border border-transparent px-2 py-1.5 font-medium text-blue-700 no-underline [overflow-wrap:anywhere] hover:border-gray-300 hover:bg-gray-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export function PageTitle({ title, crumbs, home = "/admin", homeLabel = "Dashboard" }: { title: string; crumbs?: [string, string][]; home?: string; homeLabel?: string }) {
  return (
    <div className="mb-6 flex flex-wrap gap-2 items-center justify-between">
      <h1 className="min-w-0 max-w-full text-2xl font-semibold text-gray-800 [overflow-wrap:anywhere]">{title}</h1>
      <nav aria-label="Lokasi halaman" className="min-w-0 max-w-full text-sm text-gray-500 [overflow-wrap:anywhere]">
        <Link href={home} className="admin-text-action">{homeLabel}</Link>
        {crumbs?.map(([l, h]) => <span key={h}> / <Link href={h} className="admin-text-action">{l}</Link></span>)}
        <span> / <span aria-current="page" className="text-blue-700">{title}</span></span>
      </nav>
    </div>
  );
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 rounded-2xl border border-gray-200 bg-white ${className}`}>
      {title && <div className="flex flex-wrap gap-2 items-center justify-between border-b border-gray-200 px-6 py-4"><h3 className="min-w-0 max-w-full font-semibold text-gray-800 [overflow-wrap:anywhere]">{title}</h3>{action}</div>}
      <div className="p-4 lg:p-6">{children}</div>
    </div>
  );
}

const COLORS: Record<string, string> = {
  diterima: "bg-green-50 text-green-700", lanjut: "bg-green-50 text-green-700", selesai: "bg-green-50 text-green-700", direkomendasikan: "bg-green-50 text-green-700",
  diajukan: "bg-blue-50 text-blue-700", terjadwal: "bg-blue-50 text-blue-700", baru: "bg-blue-50 text-blue-700",
  ditunda: "bg-amber-50 text-amber-700", dipertimbangkan: "bg-amber-50 text-amber-700",
  ditolak: "bg-red-50 text-red-700", tidak_lanjut: "bg-red-50 text-red-700", stop: "bg-red-50 text-red-700", batal: "bg-red-50 text-red-700", tidak_direkomendasikan: "bg-red-50 text-red-700",
};

export function Badge({ v }: { v?: string | null }) {
  const s = v ?? "baru";
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${COLORS[s] ?? "bg-gray-100 text-gray-700"}`}>{s.replace(/_/g, " ")}</span>;
}

export function Table({ head, children, sort }: { head: string[]; children: React.ReactNode; sort?: { query: SortQuery; fields: ReadonlyArray<string | null>; scope?: string } }) {
  const current = sort && readSort(sort.query, sort.scope);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-gray-200 text-xs uppercase text-gray-500">{head.map((h, i) => {
          const field = sort?.fields[i];
          const direction = current && current.key === field ? (current.dir === "desc" ? "descending" : "ascending") : undefined;
          return <th key={i} scope="col" aria-sort={direction} className="px-4 py-3 font-medium">{sort && field ? <SortLink query={sort.query} scope={sort.scope} field={field}>{h}</SortLink> : h}</th>;
        })}</tr></thead>
        <tbody className="divide-y divide-gray-100 text-gray-700">{children}</tbody>
      </table>
    </div>
  );
}

export const Td = ({ children, className = "", colSpan }: { children?: React.ReactNode; className?: string; colSpan?: number }) =>
  <td colSpan={colSpan} className={`px-4 py-3 align-top ${className}`}>{children}</td>;
