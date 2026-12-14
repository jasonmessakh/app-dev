import { SortMenu } from "@/components/admin-sort";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { notFound, redirect } from "next/navigation";
import { pageUser } from "@/hr/auth";
import { adminData } from "@/hr/admin-service";
import {
  PolicyForm,
  TypeForms,
  CalendarForms,
  MandatoryForm,
} from "@/hr/components/admin-config";
import ComponentCard from "@/hr/components/component-card";
import { PageTitle } from "@/app/admin/ui";
export const metadata = { title: "Pengaturan aplikasi" };
export default async function Page({
  params, searchParams,
}: {
  searchParams: Promise<SortQuery>;
  params: Promise<{ section: string }>;
}) {
  await pageUser("SUPERADMIN");
  const { section } = await params;
  if (section === "accounts") redirect("/admin/akun");
  const titles: Record<string, string> = {
    policy: "Kebijakan tahunan",
    calendar: "Kalender kerja",
    mandatory: "Cuti wajib",
    types: "Jenis pengajuan",
    audit: "Audit pengaturan",
  };
  if (!titles[section]) notFound();
  const q = await searchParams;
  const data = await adminData(section === "audit" ? q : {});
  return (
    <div className="space-y-6">
      <PageTitle title={titles[section]} home="/hr/admin" homeLabel="Pengaturan cuti" />
      {section === "policy" && (
        <>
          <PolicyForm />
          <ComponentCard title="Kebijakan diterbitkan">
            {data.policies.length > 0 && <SortMenu query={q} fields={[["unit","Departemen"],["year","Tahun"],["free","Kuota bebas"],["mandatory","Kuota wajib"],["expiry","Berlaku sampai"]]} />}
            {data.policies.length ? (
              sortRows(data.policies, q, {
                unit: p => p.department_id, year: p => Number(p.year), free: p => Number(p.free_quota),
                mandatory: p => Number(p.mandatory_quota), expiry: p => p.expiry_date,
              }).map((p) => (
                <p className="text-sm" key={p.id}>
                  {p.department_id} · {p.year} · Bebas {p.free_quota} · Wajib{" "}
                  {p.mandatory_quota} · Berlaku sampai {p.expiry_date}
                </p>
              ))
            ) : (
              <p className="text-sm text-gray-500">Belum ada kebijakan.</p>
            )}
          </ComponentCard>
        </>
      )}
      {section === "types" && <>
        {data.types.length > 0 && <SortMenu query={q} fields={[
          ["name","Jenis"],["active","Status"],["deduction","Potongan saldo"],["counting","Dasar hitung"],
          ["max","Maksimal hari"],["proof","Ambang bukti"],["backdate","Batas mundur"],["half","Setengah hari"],
          ["two_hours","2 jam"], ["four_hours","4 jam"], ["full_day","Sehari penuh"],
        ]} />}
        <TypeForms types={sortRows(data.types, q, {
          name: t => t.name, active: t => t.active ? "Aktif" : "Belum aktif",
          deduction: t => t.deduction === "FREE" ? "Potong" : "Tidak memotong",
          counting: t => t.counting === "WORKING" ? "Hari kerja efektif" : "Seluruh hari kalender",
          max: t => Number(t.max_days), proof: t => Number(t.proof_after),
          backdate: t => Number(t.backdate_days), half: t => t.half_day,
          two_hours: t => t.two_hours, four_hours: t => t.four_hours, full_day: t => t.full_day,
        })} />
      </>}
      {section === "mandatory" && <MandatoryForm />}
      {section === "calendar" && (
        <>
          <CalendarForms />
          <ComponentCard title="Kalender yang tersedia">
            {data.years.length > 0 && <SortMenu query={q} scope="years" fields={[["year","Tahun"],["status","Status verifikasi"]]} />}
            <div className="flex flex-wrap gap-3">
              {!data.years.length && <p className="text-sm text-gray-600">Belum ada tahun kalender kerja.</p>}
              {sortRows(data.years, q, { year: y => Number(y.year), status: y => y.verified ? "Terverifikasi" : "Perlu verifikasi" }, "years").map((y) => (
                <span
                  className="rounded-full bg-blue-50 px-4 py-2 text-sm text-blue-600"
                  key={y.year}
                >
                  {y.year} · {y.verified ? "Terverifikasi" : "Perlu verifikasi"}
                </span>
              ))}
            </div>
            {data.holidays.length > 0 && <SortMenu query={q} scope="holidays" fields={[["date","Tanggal"],["name","Nama hari libur"],["unit","Departemen"],["source","Sumber"]]} />}
            <div className="max-h-96 overflow-auto">
              {!data.holidays.length && <p className="text-sm text-gray-600">Belum ada hari libur.</p>}
              {sortRows(data.holidays, q, {
                date: h => h.date, name: h => h.name, unit: h => h.department_id || "Semua unit", source: h => h.source,
              }, "holidays").map((h) => (
                <p
                  key={h.id}
                  className="border-t border-gray-100 py-3 text-sm [overflow-wrap:anywhere]"
                >
                  {h.date} · {h.name} · {h.department_id || "Semua unit"}
                  <small className="mt-1 block text-gray-500">{h.source}</small>
                </p>
              ))}
            </div>
          </ComponentCard>
        </>
      )}
      {section === "audit" && (
        <ComponentCard title="Audit pengaturan (maksimal 100)">
          {data.audits.length > 0 && <SortMenu query={q} fields={[["action","Tindakan"],["actor","Pelaku"],["entity","ID entitas"],["time","Waktu"]]} />}
          {!data.audits.length && <p className="text-sm text-gray-600">Belum ada perubahan pengaturan yang tercatat.</p>}
          {data.audits.map((a) => (
            <div
              className="border-b border-gray-100 pb-4 text-sm [overflow-wrap:anywhere]"
              key={a.id}
            >
              <p className="font-bold">{a.action}</p>
              <p className="mt-1">
                {a.full_name || "Sistem"} · {a.entity_id}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {new Date(a.created_at).toLocaleString("id-ID", {
                  timeZone: "Asia/Jakarta",
                })}
              </p>
            </div>
          ))}
        </ComponentCard>
      )}
    </div>
  );
}
