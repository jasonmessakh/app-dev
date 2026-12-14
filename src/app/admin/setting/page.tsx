import { FieldLabel } from "../field-label";
import { SortMenu } from "@/components/admin-sort";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import { asc } from "drizzle-orm";
import { db } from "../../../db";
import { setting } from "../../../db/schema";
import { btnCls, btnGhost, Card, inputCls, PageTitle } from "../ui";
import { tambahSetting, ubahSetting } from "./actions";

export default async function Page({ searchParams }: { searchParams: Promise<SortQuery> }) {
  const query = await searchParams;
  await requireRole(["karyawan"], "/admin/setting");
  const rows = await db.select({ id: setting.id, category: setting.category, label: setting.label, isActive: setting.isActive })
    .from(setting).orderBy(asc(setting.category), asc(setting.sorting), asc(setting.label));
  const cats = [...new Set(rows.map((r) => r.category))];
  return (
    <>
      <PageTitle title="Setting Dropdown" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="min-w-0 lg:col-span-2 space-y-6">
          <SortMenu query={query} fields={[["label", "Label"], ["aktif", "Aktif"]]} />
          {cats.map((c) => (
            <Card key={c} title={`Kategori: ${c}`}>
              <div className="space-y-2">{sortRows(rows.filter((r) => r.category === c), query, { label: r => r.label, aktif: r => r.isActive }).map((r) => (
                <form key={r.id} action={ubahSetting} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input name="label" aria-label={`Label pilihan ${r.label}`} defaultValue={r.label} className={`${inputCls} min-w-40 flex-1`} />
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="isActive" defaultChecked={r.isActive} />Aktif</label>
                  <button className={btnGhost}>Simpan</button>
                  <button name="hapus" value="1" className="rounded-lg px-3 text-sm text-red-600 hover:bg-red-50">Hapus</button>
                </form>))}</div>
            </Card>))}
        </div>
        <Card title="Tambah pilihan">
          <form action={tambahSetting} className="space-y-3">
            <FieldLabel label="Kategori">
              <input name="category" list="cats" required placeholder="Mis. pilihan_sk" className={inputCls} />
            </FieldLabel>
            <datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
            <FieldLabel label="Label pilihan">
              <input name="label" required placeholder="Mis. Sabtu, 16 Januari 2027 di SK Gading" className={inputCls} />
            </FieldLabel>
            <FieldLabel label="Urutan">
              <input name="sorting" type="number" className={inputCls} />
            </FieldLabel>
            <button className={`${btnCls} w-full`}>Tambah</button>
          </form>
          <p className="mt-4 text-xs text-gray-500">Kategori dipakai Form Builder lewat kolom “kategori setting”.</p>
        </Card>
      </div>
    </>
  );
}
