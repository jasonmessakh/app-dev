import { FieldLabel } from "../../../field-label";
import { SortMenu } from "@/components/admin-sort";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { requireRole } from "@/lib/auth";
import { and, asc, desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "../../../../../db";
import { form, formQuestion, formSection, formVersion } from "../../../../../db/schema-forms";
import { Badge, btnCls, btnDanger, btnGhost, Card, inputCls, PageTitle } from "../../../ui";
import { buatDraf, hapusDraf, tambahPertanyaan, terbitkan, ubahPertanyaan } from "../actions";

const TYPES = ["text", "textarea", "date", "tel", "email", "number", "radio", "checkbox", "select", "file"];

export default async function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<SortQuery> }) {
  await requireRole(["karyawan"], "/admin/setting/form");
  const { code } = await params;
  const query = await searchParams;
  const [f] = await db.select().from(form).where(eq(form.code, code));
  if (!f) notFound();

  const versions = await db.select().from(formVersion).where(eq(formVersion.formId, f.id)).orderBy(desc(formVersion.version));
  const draft = versions.find((v) => !v.isPublished);
  const vid = draft?.id ?? f.activeVersionId;
  const secs = vid ? await db.select().from(formSection).where(eq(formSection.versionId, vid)).orderBy(asc(formSection.sorting)) : [];
  const qs = vid ? await db.select().from(formQuestion).where(eq(formQuestion.versionId, vid)).orderBy(asc(formQuestion.sorting)) : [];
  const editable = !!draft;

  const orderedQuestions = sortRows(qs, query, {
    urutan: r => r.sorting,
    label: r => r.label,
    kode: r => r.key,
    tipe: r => r.type,
    aktif: r => r.isActive,
    wajib: r => r.required,
    inti: r => r.isLocked,
    bantuan: r => r.help,
    pilihan: r => r.options?.join(", "),
    kategori: r => r.optionsFrom,
  }, "pertanyaan");
  const orderedVersions = sortRows(versions, query, {
    versi: r => r.version,
    catatan: r => r.note,
    status: r => r.isPublished,
    aktif: r => r.id === f.activeVersionId,
  }, "versi");

  return (
    <>
      <PageTitle title={f.title} crumbs={[["Form Builder", "/admin/setting/form"]]} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="min-w-0 lg:col-span-2 space-y-6">
          {!editable && <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">Anda melihat versi aktif (hanya baca). Klik <b>Buat draf versi baru</b> untuk mengubah pertanyaan.</p>}
          <SortMenu query={query} fields={[["urutan", "Urutan"], ["label", "Label"], ["kode", "Kode"], ["tipe", "Tipe"], ["aktif", "Aktif"], ["wajib", "Wajib"], ["inti", "Inti"], ["bantuan", "Teks bantuan"], ["pilihan", "Pilihan"], ["kategori", "Kategori"]]} scope="pertanyaan" />
          {secs.map((s) => (
            <Card key={s.id} title={s.title}>
              <div className="space-y-4">
                {orderedQuestions.filter(q => q.sectionId === s.id).map((q) => (
                  <form key={q.id} action={ubahPertanyaan} className={`rounded-lg border p-4 ${q.isActive ? "border-gray-200" : "border-dashed border-gray-300 bg-gray-50"}`}>
                    <input type="hidden" name="id" value={q.id} /><input type="hidden" name="code" value={code} />
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                      <span className="font-mono [overflow-wrap:anywhere]">{q.key}</span><span>· {q.type}</span>
                      {q.isLocked && <span className="rounded bg-gray-100 px-2 py-0.5">🔒 inti</span>}
                      {!q.isActive && <span className="rounded bg-gray-100 px-2 py-0.5">nonaktif</span>}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-6 gap-3">
                      <FieldLabel label="Pertanyaan" className="lg:col-span-5">
                        <input name="label" defaultValue={q.label} disabled={!editable} className={inputCls} />
                      </FieldLabel>
                      <FieldLabel label="Urutan">
                        <input name="sorting" type="number" defaultValue={q.sorting} disabled={!editable} className={inputCls} />
                      </FieldLabel>
                      <FieldLabel label="Teks bantuan (opsional)" className="lg:col-span-6">
                        <input name="help" defaultValue={q.help ?? ""} disabled={!editable} className={inputCls} />
                      </FieldLabel>
                      {["radio", "checkbox", "select"].includes(q.type) && !q.isLocked && (<>
                        <FieldLabel label="Pilihan (satu per baris)" className="lg:col-span-4">
                          <textarea name="options" rows={3} defaultValue={(q.options ?? []).join("\n")} placeholder="Satu pilihan per baris" disabled={!editable} className={inputCls} />
                        </FieldLabel>
                        <FieldLabel label="Kategori pilihan dari pengaturan" className="lg:col-span-2">
                          <input name="optionsFrom" defaultValue={q.optionsFrom ?? ""} disabled={!editable} className={inputCls} />
                        </FieldLabel>
                      </>)}
                    </div>
                    {editable && (
                      <div className="mt-3 flex items-center gap-4 text-sm">
                        {!q.isLocked && <>
                          <label className="flex items-center gap-1"><input type="checkbox" name="required" defaultChecked={q.required} />Wajib</label>
                          <label className="flex items-center gap-1"><input type="checkbox" name="isActive" defaultChecked={q.isActive} />Aktif</label>
                        </>}
                        <button className={`${btnGhost} ml-auto`}>Simpan</button>
                      </div>)}
                  </form>))}
              </div>
            </Card>))}
        </div>

        <div className="space-y-6">
          <Card title="Versi">
            <SortMenu query={query} fields={[["versi", "Versi"], ["catatan", "Catatan"], ["status", "Status"], ["aktif", "Aktif"]]} scope="versi" />
            <ul className="mb-4 space-y-2 text-sm">{orderedVersions.map((v) => (
              <li key={v.id} className="flex items-center justify-between">
                <span>Versi {v.version}{v.id === f.activeVersionId && " (aktif)"}<br /><span className="text-xs text-gray-500">{v.note}</span></span>
                <Badge v={v.isPublished ? "selesai" : "baru"} />
              </li>))}</ul>
            {draft ? (
              <div className="flex gap-2">
                <form action={terbitkan}><input type="hidden" name="versionId" value={draft.id} /><input type="hidden" name="code" value={code} /><button className={btnCls}>Terbitkan</button></form>
                <form action={hapusDraf}><input type="hidden" name="versionId" value={draft.id} /><input type="hidden" name="code" value={code} /><button className={btnDanger}>Hapus draf</button></form>
              </div>
            ) : (
              <form action={buatDraf} className="space-y-2">
                <input type="hidden" name="code" value={code} />
                <FieldLabel label="Catatan perubahan">
                  <input name="note" className={inputCls} />
                </FieldLabel>
                <button className={`${btnCls} w-full`}>Buat draf versi baru</button>
              </form>)}
          </Card>

          {editable && (
            <Card title="Tambah pertanyaan">
              <form action={tambahPertanyaan} className="space-y-3">
                <input type="hidden" name="code" value={code} />
                <FieldLabel label="Bagian formulir">
                  <select name="sectionId" required className={inputCls}>{secs.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
                </FieldLabel>
                <FieldLabel label="Kode unik">
                  <input name="key" required placeholder="Mis. gerejaAsal" className={inputCls} />
                </FieldLabel>
                <FieldLabel label="Pertanyaan">
                  <input name="label" required className={inputCls} />
                </FieldLabel>
                <FieldLabel label="Jenis jawaban">
                  <select name="type" className={inputCls}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
                </FieldLabel>
                <FieldLabel label="Teks bantuan (opsional)">
                  <input name="help" className={inputCls} />
                </FieldLabel>
                <FieldLabel label="Pilihan (satu per baris)">
                  <textarea name="options" rows={3} className={inputCls} />
                </FieldLabel>
                <FieldLabel label="Kategori pilihan dari pengaturan">
                  <input name="optionsFrom" className={inputCls} />
                </FieldLabel>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="required" />Wajib diisi</label>
                <button className={`${btnCls} w-full`}>Tambah</button>
              </form>
            </Card>)}
        </div>
      </div>
    </>
  );
}
