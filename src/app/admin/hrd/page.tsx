import { btnCls, inputCls } from "@/app/admin/ui";
import { SortMenu } from "@/components/admin-sort";
import type { SortQuery } from "@/lib/admin-sort";
import { pageUser } from "@/hr/auth";
import { report, reportRoster, hrdRequests } from "@/hr/queries";
import { today } from "@/hr/domain";
import HrReport from "@/hr/components/hr-report";
import RequestList from "@/hr/components/request-list";
export const metadata = { title: "Ruang Admin HRD" };
const requestFields: [string, string][] = [
  ["employee", "Karyawan"], ["type", "Jenis"], ["source", "Sumber"],
  ["start", "Tanggal mulai"], ["end", "Tanggal akhir"], ["days", "Durasi"], ["status", "Status"],
];
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SortQuery>;
}) {
  const u = await pageUser("HRD");
  const q = await searchParams;
  const candidate = Number(q.year);
  const year = Number.isInteger(candidate) && candidate >= 2020 && candidate <= 2100
    ? candidate : Number(today().slice(0, 4));
  const [rows, roster, requests, pending] = await Promise.all([
    report(u, year),
    reportRoster(u, year),
    hrdRequests(u, q, false),
    hrdRequests(u, q, true),
  ]);
  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold tracking-widest text-blue-600 uppercase">
          Kepegawaian
        </p>
        <h1 className="mt-2 text-2xl font-semibold">Ruang Admin HRD</h1>
        <p className="mt-2 text-sm text-gray-500">
          Seluruh departemen, satu rekap yang dapat ditelusuri.
        </p>
      </div>
      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold">Rekap {year}</h2>
          <form className="flex gap-2">
            {Object.entries(q).filter(([key]) => key !== "year").flatMap(([key, value]) =>
              (Array.isArray(value) ? value : value ? [value] : []).map((v, i) =>
                <input type="hidden" key={`${key}-${i}`} name={key} value={v} />))}
            <input
              aria-label="Tahun laporan"
              className={`${inputCls} max-w-24`}
              name="year"
              type="number"
              min={2020}
              max={2100}
              defaultValue={year}
            />
            <button type="submit" className={btnCls}>
              Tampilkan
            </button>
          </form>
        </div>
        <HrReport query={q} year={year} roster={roster} rows={rows} />
      </section>
      <section>
        <h2 className="mb-4 text-xl font-bold">Menunggu tindak lanjut</h2>
        <SortMenu query={q} scope="pending" fields={requestFields} />
        <RequestList basePath="/admin/hrd/requests" items={pending} />
      </section>
      <details>
        <summary className="admin-disclosure font-bold">
          Daftar permohonan (maksimal 500)
        </summary>
        <div className="mt-4">
          <SortMenu query={q} scope="requests" fields={requestFields} />
          <RequestList basePath="/admin/hrd/requests" items={requests} />
        </div>
      </details>
    </div>
  );
}
