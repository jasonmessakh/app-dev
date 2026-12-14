import { notFound } from "next/navigation";
import Link from "next/link";
import { pageUser } from "@/hr/auth";
import { pool } from "@/hr/db";
import EmployeeEditor from "@/hr/components/employee-editor";
import { PageTitle } from "@/app/admin/ui";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await pageUser("SUPERADMIN");
  const { id } = await params;
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) notFound();
  const { rows: [account] } = await pool.query(
    `SELECT d.id, d.email, d.active, d.full_name, d.roles, e.code, e.id employee_id, e.starts_on, e.ends_on,
      (SELECT department_id FROM hr_assignment WHERE employee_id=e.id ORDER BY effective_on DESC LIMIT 1) department_id,
      (SELECT manager_id FROM hr_reporting_line WHERE employee_id=e.id) manager_id
    FROM hr_account_directory d LEFT JOIN hr_employee e ON e.id=d.employee_id WHERE d.account_id=$1`, [id]);
  if (!account) notFound();
  const { rows: managers } = await pool.query(
    "SELECT employee_id,full_name FROM hr_account_directory WHERE active AND employee_id IS NOT NULL AND id<>$1 AND 'ATASAN_1'=ANY(roles) ORDER BY full_name",
    [account.id]);
  return <div className="max-w-3xl">
    <PageTitle home="/admin/home" homeLabel="Pilih modul" title={account.full_name} crumbs={[["Akun & Peran", "/admin/akun"]]} />
    <EmployeeEditor account={account} managers={managers} />
    <Link className="admin-text-action mt-4 text-sm" href="/admin/akun">Kembali ke daftar akun</Link>
  </div>;
}
