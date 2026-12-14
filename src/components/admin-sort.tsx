import Link from "next/link";
import { readSort, sortHref, type SortQuery } from "@/lib/admin-sort";

type SortingProps = { query: SortQuery; scope?: string };

export function SortLink({ query, scope, field, children }: SortingProps & { field: string; children: React.ReactNode }) {
  const current = readSort(query, scope);
  const active = current.key === field;
  return <Link scroll={false} prefetch={false} href={sortHref(query, field, scope)}
    className="relative inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-inherit no-underline hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
    {children}
    <svg aria-hidden="true" focusable="false" width="10" height="14" viewBox="0 0 10 14"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
      className="shrink-0 text-slate-500">
      <path d="m2 5 3-3 3 3" className={active && current.dir === "asc" ? "stroke-blue-700 stroke-[2.6]" : undefined} />
      <path d="m2 9 3 3 3-3" className={active && current.dir === "desc" ? "stroke-blue-700 stroke-[2.6]" : undefined} />
    </svg>
    <span className="sr-only">{active && current.dir === "asc" ? ", urutkan menurun" : ", urutkan menaik"}</span>
  </Link>;
}

export function SortMenu({ query, fields, scope }: SortingProps & { fields: ReadonlyArray<readonly [string, string]> }) {
  if (!fields.length) return null;
  const current = readSort(query, scope);
  const selected = fields.find(([key]) => key === current.key);
  return <details className="my-2 text-sm">
    <summary className="admin-disclosure w-fit cursor-pointer font-semibold text-blue-700">
      Urutkan{selected ? " · " + selected[1] + (current.dir === "desc" ? " ↓" : " ↑") : ""}
    </summary>
    <div className="flex flex-wrap gap-x-4 gap-y-2 py-2">{fields.map(([key, label]) =>
      <SortLink key={key} query={query} scope={scope} field={key}>{label}</SortLink>)}</div>
  </details>;
}
