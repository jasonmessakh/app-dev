import { SortMenu } from "@/components/admin-sort";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { registrationSK, registrationSKChildren, registrationSKParents, registrationSKReference } from "@/db/schema";
import { interviewSchedule } from "@/db/schema-auth";
import { requireRole } from "@/lib/auth";
import { getAnswers } from "@/lib/answers";
import { AnswerList, Panel } from "@/components/answer-list";
import { btnCls, inputCls } from "@/app/admin/ui";
import { simpanCatatan } from "@/app/(staff)/wawancara/[id]/actions";



const REKOM = [["direkomendasikan", "Direkomendasikan"], ["dipertimbangkan", "Dipertimbangkan"], ["tidak_direkomendasikan", "Tidak direkomendasikan"]];

export async function InterviewDetail({ id, desktop = false, query = {} }: { id: string; desktop?: boolean; query?: SortQuery }) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const u = await requireRole(desktop ? ["admin"] : ["interviewer"], desktop ? `/admin/wawancara/${id}` : `/wawancara/${id}`);

  const [iv] = await db.select().from(interviewSchedule).where(eq(interviewSchedule.id, id));
  if (!iv || (!desktop && iv.interviewerId !== u.id)) notFound();

  const regId = iv.registrationSKID;
  const [reg] = await db.select().from(registrationSK).where(eq(registrationSK.id, regId));
  const parents = await db.select().from(registrationSKParents).where(eq(registrationSKParents.registrationSKID, regId));
  const kids = await db.select().from(registrationSKChildren).where(eq(registrationSKChildren.registrationSKID, regId)).orderBy(asc(registrationSKChildren.noChild));
  const refs = await db.select().from(registrationSKReference).where(eq(registrationSKReference.registrationSKID, regId)).orderBy(asc(registrationSKReference.noReference));

  const daftar = await getAnswers("registration_sk", regId);
  const suami = parents.find((p) => p.parentsRole === "suami");
  const istri = parents.find((p) => p.parentsRole === "istri");
  const ansSuami = suami ? await getAnswers("parents", suami.id, suami.answers as Record<string, unknown> | null) : [];
  const ansIstri = istri ? await getAnswers("parents", istri.id, istri.answers as Record<string, unknown> | null) : [];
  const orderedKids = sortRows(kids, query, { nama: r => r.fullNameChild, lahir: r => r.birthday, gender: r => r.gender, terdaftar: r => r.isRegister });
  const ansRefs = await Promise.all(refs.map((r) => getAnswers("reference", r.id, r.answers as Record<string, unknown> | null)));

  const waktu = iv.scheduledAt.toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Jakarta" });
  const info = [["Suami", `${reg?.fullNameHusband ?? "-"} · ${reg?.hpHusband ?? ""}`], ["Istri", `${reg?.fullNameWife ?? "-"} · ${reg?.hpWife ?? ""}`],
    ["Tanggal menikah", reg?.marriageDate ?? "-"], ["Alamat", reg?.address ?? "-"], ["SK", reg?.pilihSK ?? "-"], ["Periode", reg?.periode ?? "-"]];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <p className="text-xs opacity-90">{waktu}</p>
        <h1 className="mt-1 text-2xl font-extrabold leading-tight">{reg?.fullNameHusband} &amp; {reg?.fullNameWife}</h1>
        <p className="mt-1 text-sm opacity-90">{iv.mode === "online" ? "Online" : iv.location ?? "Onsite"}</p>
        {iv.meetingLink && <a href={iv.meetingLink} target="_blank" rel="noreferrer" className={btnCls + " mt-4"}>Buka link wawancara</a>}
      </section>

      <Panel title="Ringkasan" open>
        <dl className="space-y-2">{info.map(([k, v]) => (
          <div key={k} className="flex gap-3 text-sm"><dt className="w-32 shrink-0 text-gray-500">{k}</dt><dd className="font-semibold break-words">{v}</dd></div>))}
        </dl>
      </Panel>

      <Panel title="Anak" badge={`${kids.length}`}>
        {desktop && kids.length > 1 && <SortMenu query={query} fields={[["nama","Nama"],["lahir","Tanggal lahir"],["gender","Jenis kelamin"],["terdaftar","Didaftarkan"]]} />}
        {kids.length ? <ul className="space-y-2">{orderedKids.map((k) => (
          <li key={k.id} className="rounded-2xl bg-gray-50 p-3">
            <p className="font-bold">{k.fullNameChild} {k.isRegister && <span className="ml-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">Didaftarkan</span>}</p>
            <p className="text-sm text-gray-500">{k.birthday ?? "-"} · {k.gender ?? "-"}</p>
          </li>))}</ul> : <p className="text-sm text-gray-500">Tidak ada data anak.</p>}
      </Panel>

      <Panel title="Form Pendaftaran"><AnswerList groups={daftar} /></Panel>
      <Panel title="Form Suami" badge={suami?.isFill ? "Sudah diisi" : "Belum diisi"}><AnswerList groups={ansSuami} /></Panel>
      <Panel title="Form Istri" badge={istri?.isFill ? "Sudah diisi" : "Belum diisi"}><AnswerList groups={ansIstri} /></Panel>
      {refs.map((r, i) => (
        <Panel key={r.id} title={`Referensi ${r.noReference ?? i + 1}`} badge={r.isFill ? "Sudah diisi" : "Belum diisi"}>
          <p className="mb-3 text-sm"><b>{r.fullNameReference}</b> · {r.relationshipReference ?? "-"} · {r.hpReference ?? ""}</p>
          <AnswerList groups={ansRefs[i]} />
        </Panel>
      ))}

      <form action={simpanCatatan} className="card space-y-4">
        <input type="hidden" name="id" value={iv.id} />
        <input type="hidden" name="surface" value={desktop ? "admin" : "mobile"} />
        <h2 className="text-lg font-bold">Catatan wawancara</h2>
        <textarea name="notes" rows={6} defaultValue={iv.notes ?? ""} aria-label="Catatan wawancara" className={inputCls} placeholder="Tulis catatan selama wawancara…" />
        <fieldset className="space-y-2"><legend className="mb-1 text-sm font-semibold">Rekomendasi</legend>
          {REKOM.map(([v, l]) => (
            <label key={v} className="flex items-center gap-3 rounded-lg border border-gray-300 p-3">
              <input type="radio" name="recommendation" value={v} defaultChecked={iv.recommendation === v} className="accent-blue-600" />{l}
            </label>))}
        </fieldset>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="selesai" defaultChecked={iv.status === "selesai"} className="accent-blue-600" />Tandai wawancara selesai</label>
        <button className={btnCls}>Simpan</button>
      </form>
    </div>
  );
}
