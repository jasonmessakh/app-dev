import { pageUser } from "@/hr/auth";
import { pool } from "@/hr/db";
import RequestForm from "@/hr/components/request-form";
export const metadata = { title: "Ajukan permohonan" };
export default async function Page() {
  await pageUser("KARYAWAN");
  const types = (
    await pool.query(
      "SELECT id,name,category,deduction,half_day,full_day,two_hours,four_hours FROM hr_leave_type WHERE active ORDER BY category,name",
    )
  ).rows;
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Ajukan permohonan</h1>
      <p className="mt-2 mb-7 text-sm text-gray-500">
        Pilih waktu, periksa saldo, lalu kirim kepada atasan.
      </p>
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8">
        <RequestForm types={types} />
      </div>
    </div>
  );
}
