"use client";

import Link from "next/link";
import { nameLinkCls } from "@/app/admin/ui";
import { SortLink } from "@/components/admin-sort";
import { readSort, type SortQuery } from "@/lib/admin-sort";
import { orderReportForDisplay } from "@/hr/report-display-order";
import { useMemo, useRef, useState } from "react";
import {
  buildMonthlyReport,
  REPORT_CATEGORIES,
  REPORT_MONTHS,
  type ReportCategory,
  type ReportRosterEmployee,
  type ReportRow,
} from "@/hr/monthly-report";
import { downloadMonthlyReportXlsx } from "@/hr/monthly-report-xlsx";
import { Button } from "./button";
import { Select } from "./fields";
import styles from "./hr-report.module.css";

const categoryNames: Record<ReportCategory, string> = { IZIN: "Izin", SAKIT: "Sakit", CUTI: "Cuti" };
const cardOrder = ["CUTI", "SAKIT", "IZIN"] as const;
const days = new Intl.NumberFormat("id-ID");
const columnGroups = [...REPORT_MONTHS, "TOTAL"];

interface ReportProps {
  query: SortQuery;
  rows: ReportRow[];
  roster: ReportRosterEmployee[];
  year: number;
}

export default function HrReport({ rows, roster, year, query }: ReportProps) {
  const department = typeof query.reportUnit === "string" ? query.reportUnit : "";
  const category = REPORT_CATEGORIES.find((item) => item === query.reportCategory) ?? "";
  const report = useMemo(
    () => buildMonthlyReport(roster, rows, department, category),
    [roster, rows, department, category],
  );
  const view = useMemo(() => orderReportForDisplay(report, query), [report, query]);
  function ariaOrder(field: string, scope: string) {
    const sort = readSort(query, scope);
    return sort.key === field ? (sort.dir === "asc" ? "ascending" : "descending") : undefined;
  }
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const employeeCount = report.groups.reduce((count, group) => count + group.employees.length, 0);
  const yearSuffix = String(year).slice(-2);

  async function download() {
    setExportError(false);
    setExporting(true);
    try {
      await downloadMonthlyReportXlsx(report, year, category);
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="min-w-0 space-y-5">
      <form key={JSON.stringify([department, category])} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(query).filter(([key]) => !["reportUnit", "reportCategory"].includes(key)).flatMap(([key, value]) =>
          (Array.isArray(value) ? value : value ? [value] : []).map((v, i) =>
            <input type="hidden" key={key + i} name={key} value={v} />))}
        <Select label="Departemen" name="reportUnit" defaultValue={department}>
          <option value="">Semua departemen</option>
          {report.departments.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
        </Select>
        <Select label="Kategori" name="reportCategory" defaultValue={category}>
          <option value="">Semua kategori</option>
          {REPORT_CATEGORIES.map((key) => <option key={key} value={key}>{categoryNames[key]}</option>)}
        </Select>
        <div className="flex items-end">
          <Button type="submit">Terapkan filter</Button>
        </div>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Ringkasan {year}</h3>
          <p className="text-sm text-slate-600">{department || "Semua departemen"} · {category ? categoryNames[category] : "Semua kategori"}</p>
        </div>
        <div className="flex flex-col items-start gap-1">
          <Button type="button" size="lg" variant="outline" disabled={exporting} onClick={download}>
            {exporting ? "Menyiapkan Excel…" : "Unduh Excel sesuai rekap"}
          </Button>
          {exportError && <p role="alert" className="text-xs text-red-700">Ekspor gagal. Coba unduh kembali.</p>}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {cardOrder.map((key) => (
          <div key={key} className="flex flex-wrap items-baseline justify-between gap-x-2 rounded-xl bg-blue-50 px-3 py-3 sm:px-4">
            <p className="text-sm font-semibold text-blue-800">{categoryNames[key]}</p>
            <p className="font-bold tabular-nums">
              {category && category !== key ? (
                <><span aria-hidden="true">—</span><span className="sr-only">Di luar filter</span></>
              ) : (
                <>
                  <span className="text-xl">{days.format(report.totals[key])}</span>{" "}
                  <span className="text-xs font-normal">hari</span>
                </>
              )}
            </p>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="hr-monthly-title" className="font-bold">Rekap bulanan sesuai filter</h3>
            <p aria-live="polite" className="text-xs text-gray-600">
              {employeeCount} karyawan dalam {report.groups.length} departemen
            </p>
          </div>
          {employeeCount > 0 && (
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
              <button type="button" className={styles.scrollButton}
                aria-label="Geser ke Januari" title="Geser ke Januari"
                onClick={() => scroller.current?.scrollTo({ left: 0 })}>
                ‹
              </button>
              <span>Jan–Des {year}</span>
              <button type="button" className={styles.scrollButton}
                aria-label="Geser ke Desember dan total tahunan" title="Geser ke Desember dan total tahunan"
                onClick={() => scroller.current?.scrollTo({ left: scroller.current.scrollWidth })}>
                ›
              </button>
            </div>
          )}
        </div>
        {employeeCount > 0 ? (
          <div ref={scroller} className={styles.scroller} role="region" aria-labelledby="hr-monthly-title" tabIndex={0}>
            <table className={styles.table} aria-describedby="hr-report-legend">
              <caption className="sr-only">Rekap bulanan karyawan {year}, dalam hari</caption>
              <colgroup><col className={styles.nameColumn} /></colgroup>
              {columnGroups.map((group, index) => (
                <colgroup key={group} span={REPORT_CATEGORIES.length} className={index % 2 ? styles.alternate : undefined} />
              ))}
              <thead>
                <tr>
                  <th scope="col" rowSpan={2} className={styles.identity}
                    aria-sort={view.nameQuery.monthly_dir === "desc" ? "descending" : "ascending"}>
                    <SortLink query={view.nameQuery} field="name" scope="monthly">Nama karyawan</SortLink>
                  </th>
                  {columnGroups.map((group) => (
                    <th scope="colgroup" colSpan={REPORT_CATEGORIES.length} key={group}>
                      {group === "TOTAL" ? "TOTAL" : `${group}${yearSuffix}`}
                    </th>
                  ))}
                </tr>
                <tr>
                  {columnGroups.map((group) => REPORT_CATEGORIES.map((key) => (
                    <th key={`${group}-${key}`} scope="col" data-excluded={Boolean(category && category !== key) || undefined}>
                      {categoryNames[key]}<span className="sr-only"> {group}</span>
                      {category && category !== key && <span className="sr-only"> (di luar filter)</span>}
                    </th>
                  )))}
                </tr>
              </thead>
              {view.groups.map((group) => (
                <tbody key={group.department}>
                  <tr className={styles.group}>
                    <th scope="rowgroup" className={styles.identity}>{group.department}</th>
                    <td colSpan={columnGroups.length * REPORT_CATEGORIES.length} />
                  </tr>
                  {group.employees.map((employee) => (
                    <tr key={employee.employee_id}>
                      <th scope="row" className={styles.identity}>
                        {employee.name}
                        <small className="block font-normal text-slate-500">{employee.code}</small>
                      </th>
                      {[...employee.months, employee.totals].map((counts, index) => REPORT_CATEGORIES.map((key) => {
                        const excluded = Boolean(category && category !== key);
                        const value = counts[key];
                        const annual = index === REPORT_MONTHS.length;
                        return (
                          <td key={`${index}-${key}`} data-excluded={excluded || undefined}
                            aria-label={excluded ? "Di luar filter" : undefined}>
                            {!excluded && (value !== 0 || annual) ? days.format(value) : null}
                          </td>
                        );
                      }))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-gray-200 px-4 py-6 text-sm text-gray-600">
            Tidak ada karyawan untuk departemen dan tahun yang dipilih.
          </p>
        )}
        <p id="hr-report-legend" className="text-xs text-gray-600">
          Pengajuan singkat tanpa potongan saldo pada hari kerja dihitung 1. {category
            ? "Sel bulanan kosong pada kategori terpilih berarti 0 hari. Sel berarsir menandai kategori di luar filter."
            : "Sel bulanan kosong berarti 0 hari."}{" "}
          Total tahunan mencakup Januari–Desember.
        </p>
      </div>
      <details>
        <summary className="admin-disclosure text-sm font-bold">Lihat {report.details.length} baris detail harian</summary>
        {report.details.length > 0 ? (
          <div className="mt-4 max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Detail harian sesuai filter, {year}</caption>
              <thead>
                <tr>
                  {[["date", "Tanggal"], ["employee", "Karyawan"], ["unit", "Unit"], ["type", "Jenis"], ["days", "Hari"]].map(([field, heading]) => (
                    <th scope="col" className="px-3 py-2 text-start" key={field} aria-sort={ariaOrder(field, "daily")}>
                      <SortLink query={query} field={field} scope="daily">{heading}</SortLink>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.details.map((row) => (
                  <tr key={`${row.request_id}-${row.date}`} className="border-t border-gray-100">
                    <td className="px-3 py-3 whitespace-nowrap">{row.date}</td>
                    <td className="px-3">{row.full_name}</td>
                    <td className="px-3">{row.department_id}</td>
                    <td className="px-3">
                      <Link className={nameLinkCls} href={`/admin/hrd/requests/${row.request_id}`}>
                        {row.type_name}<span className="sr-only">, {row.full_name}, {row.date}</span>
                      </Link>
                      {row.source === "MANDATORY" ? " · Wajib" : ""}
                    </td>
                    <td className="px-3">{days.format(row.fraction)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="mt-2 text-sm text-gray-600">Tidak ada hari yang disetujui untuk filter ini.</p>}
      </details>
      <p className="text-xs text-gray-500">
        Angka menunjukkan hari yang disetujui, termasuk tanggal mendatang. Permohonan menunggu dan dibatalkan tidak dihitung.
      </p>
    </section>
  );
}
