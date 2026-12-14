import Link from "next/link";
import type { SortQuery } from "@/lib/admin-sort";
import { inputCls } from "../ui";

export function queryText(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export function KeepFields({ query, names }: { query: SortQuery; names: string[] }) {
  return names.map(name => {
    const value = queryText(query[name]);
    return value ? <input key={name} type="hidden" name={name} value={value} /> : null;
  });
}

export const home = "/admin/group";

export function Tabs({ items, current }: { items: [string, string][]; current: string }) {
  return <nav aria-label="Tampilan grup" className="flex flex-wrap gap-2">
    {items.map(([label, href]) => <Link key={href} href={href} aria-current={current === label ? "page" : undefined}
      className={"rounded-lg border px-3 py-2 text-sm font-medium no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 " + (current === label ? "border-blue-700 bg-blue-700 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-100")}>{label}</Link>)}
  </nav>;
}

export function CatalogTabs({ types = false }: { types?: boolean }) {
  return <Tabs items={[["Daftar Grup", home], ["Tipe Grup", home + "/tipe"]]} current={types ? "Tipe Grup" : "Daftar Grup"} />;
}

export function NameField({ value, label }: { value?: string; label: string }) {
  return <label>{label}<input required name="name" className={inputCls} defaultValue={value} maxLength={160} /></label>;
}

export function Reason() {
  return <label>Alasan (opsional)<input name="reason" maxLength={500} className={inputCls} /></label>;
}

export function TypeSelect({ types, current }: { types: {id:string;name:string;active:boolean}[]; current?: string | null }) {
  return <label>Tipe grup<select required className={inputCls} name="typeId" defaultValue={current ?? ""}>
    <option value="" disabled>Pilih tipe</option>{types.filter(t => t.active || t.id === current).map(t =>
      <option key={t.id} value={t.id}>{t.name}{t.active ? "" : " (nonaktif)"}</option>)}
  </select></label>;
}
