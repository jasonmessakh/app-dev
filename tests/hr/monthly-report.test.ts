import assert from "node:assert/strict";
import { test } from "node:test";
import { orderReportForDisplay } from "../../src/hr/report-display-order";
import {
  buildMonthlyReport,
  REPORT_CATEGORIES,
  type ReportRosterEmployee,
  type ReportRow,
} from "../../src/hr/monthly-report";

const transferred: ReportRosterEmployee = {
  employee_id: "one",
  full_name: "Ayu",
  code: "P01",
  department_id: "SK",
  departments: ["EUNIKE", "SK"],
};
const noLeave: ReportRosterEmployee = {
  employee_id: "two",
  full_name: "Ayu",
  code: "P02",
  department_id: "EUNIKE",
  departments: ["EUNIKE"],
};
const roster = [transferred, noLeave];
const zero = { IZIN: 0, SAKIT: 0, CUTI: 0 };
function day(
  date: string,
  department_id: string,
  category: ReportRow["category"],
  fraction: number,
  source = "PERSONAL",
): ReportRow {
  return {
    employee_id: transferred.employee_id, full_name: transferred.full_name,
    code: transferred.code, date, department_id, category, fraction,
    type_name: category, source, request_id: "req-" + date,
  };
}
const days = [
  day("2026-01-02", "EUNIKE", "IZIN", 0.5),
  day("2026-12-01", "SK", "SAKIT", 1),
  day("2026-12-02", "SK", "CUTI", 1),
  day("2026-12-03", "SK", "CUTI", 1),
  day("2026-12-04", "SK", "CUTI", 1, "MANDATORY"),
];

test("semua departemen membukukan mutasi sekali serta memisahkan hari bulanan I/S/C", () => {
  const report = buildMonthlyReport(roster, days);
  assert.deepEqual(report.departments, ["EUNIKE", "EUREKA", "SK", "RSK"]);
  assert.deepEqual(REPORT_CATEGORIES, ["IZIN", "SAKIT", "CUTI"]);
  assert.deepEqual(report.groups.map(group => group.department), ["EUNIKE", "SK"]);
  assert.deepEqual(report.groups.map(group => group.employees.map(e => e.code)), [["P02"], ["P01"]]);
  const [empty, actual] = report.groups.map(group => group.employees[0]);
  assert.equal(empty.months.length, 12);
  for (const month of empty.months) assert.deepEqual(month, zero);
  assert.deepEqual(empty.totals, zero);
  assert.equal(actual.months.length, 12);
  assert.deepEqual(actual.months[0], { IZIN: 0.5, SAKIT: 0, CUTI: 0 });
  assert.deepEqual(actual.months[11], { IZIN: 0, SAKIT: 1, CUTI: 3 });
  for (const month of actual.months.slice(1, 11)) assert.deepEqual(month, zero);
  assert.deepEqual(actual.totals, { IZIN: 0.5, SAKIT: 1, CUTI: 3 });
  assert.deepEqual(report.totals, actual.totals);
  assert.deepEqual(report.details, days);
});

test("filter departemen lama memilih pegawai mutasi dan hanya hari pada unit tersebut", () => {
  const report = buildMonthlyReport(roster, days, "EUNIKE");
  assert.deepEqual(report.groups.map(g => g.department), ["EUNIKE"]);
  assert.deepEqual(new Set(report.groups[0].employees.map(e => e.code)), new Set(["P01", "P02"]));
  assert.deepEqual(report.details, [days[0]]);
  assert.deepEqual(report.totals, { IZIN: 0.5, SAKIT: 0, CUTI: 0 });
  const noMatch = buildMonthlyReport(roster, days, "EUNIKE", "SAKIT");
  assert.equal(noMatch.groups[0].employees.length, 2);
  assert.deepEqual(noMatch.totals, zero);
  assert.deepEqual(noMatch.details, []);
  for (const person of noMatch.groups[0].employees) assert.deepEqual(person.totals, zero);
});

test("filter kategori tetap menampilkan pegawai nol, sementara detail hanya memuat kategori terpilih", () => {
  const report = buildMonthlyReport(roster, days, "", "SAKIT");
  assert.deepEqual(report.groups.flatMap(g => g.employees.map(e => e.code)), ["P02", "P01"]);
  assert.deepEqual(report.details, [days[1]]);
  assert.deepEqual(report.totals, { IZIN: 0, SAKIT: 1, CUTI: 0 });
  assert.deepEqual(report.groups[1].employees[0].months[11], report.totals);
});

test("tahun tanpa transaksi tetap berisi roster, diurutkan menurut unit, termasuk tanpa penempatan", () => {
  const units = ["RSK", "SK", null, "EUREKA", "EUNIKE"];
  const people = units.map((department_id, i) => ({
    employee_id: String(i), full_name: "Uji " + i, code: "U" + i,
    department_id, departments: department_id ? [department_id] : [],
  }));
  const report = buildMonthlyReport(people, []);
  assert.deepEqual(report.groups.map(g => g.department), [
    "EUNIKE", "EUREKA", "SK", "RSK", "Belum ada departemen",
  ]);
  assert.deepEqual(report.details, []);
  assert.deepEqual(report.totals, zero);
  for (const group of report.groups) {
    assert.equal(group.employees.length, 1);
    assert.deepEqual(group.employees[0].totals, zero);
  }
});

test("rekap hanya mengurutkan nama di dalam setiap departemen dan menjaga data ekspor", () => {
  const report = buildMonthlyReport([
    ...roster,
    { ...transferred, employee_id: "three", full_name: "Zaki", code: "A03" },
    { ...noLeave, employee_id: "four", full_name: "Bima", code: "A04" },
  ], days);
  const names = (groups: typeof report.groups) => groups.map(group => [
    group.department, group.employees.map(employee => employee.name),
  ]);
  const ascending = [["EUNIKE", ["Ayu", "Bima"]], ["SK", ["Ayu", "Zaki"]]];
  for (const oldKey of [undefined, "code", "department", "Jan-IZIN", "TOTAL-CUTI"]) {
    const view = orderReportForDisplay(report, { monthly_sort: oldKey, monthly_dir: "desc" });
    assert.deepEqual(names(view.groups), ascending);
    assert.equal(view.nameQuery.monthly_dir, "asc");
  }
  const view = orderReportForDisplay(report, {
    monthly_sort: "name", monthly_dir: "desc", daily_sort: "date", daily_dir: "desc",
  });
  assert.deepEqual(names(view.groups), [["EUNIKE", ["Bima", "Ayu"]], ["SK", ["Zaki", "Ayu"]]]);
  assert.equal(view.groups[1].employees[1].months[0].IZIN, 0.5);
  assert.deepEqual(view.details.map(row => row.date), days.map(row => row.date).reverse());
  assert.deepEqual(names(report.groups), ascending);
  assert.deepEqual(report.details, days);
});
