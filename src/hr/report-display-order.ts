import { sortRows, withDefaultSort, type SortFields, type SortQuery } from "../lib/admin-sort";
import type { MonthlyReport, ReportRow } from "./monthly-report";

const detailFields: SortFields<ReportRow> = {
  date: row => row.date,
  employee: row => row.full_name,
  unit: row => row.department_id,
  type: row => row.type_name + (row.source === "MANDATORY" ? " · Wajib" : ""),
  days: row => row.fraction,
};

/** A view over the filtered report; XLSX receives the original department and row order. */
export function orderReportForDisplay(report: MonthlyReport, query: SortQuery) {
  const nameQuery = withDefaultSort(query, "name", ["name"], "monthly");
  return {
    nameQuery,
    groups: report.groups.map(group => ({
      ...group,
      employees: sortRows(group.employees, nameQuery, { name: employee => employee.name }, "monthly"),
    })),
    details: sortRows(report.details, query, detailFields, "daily"),
  };
}
