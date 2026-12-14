export const REPORT_CATEGORIES = ["IZIN", "SAKIT", "CUTI"] as const;
export const REPORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sept", "Okt", "Nov", "Des",
] as const;
export type ReportCategory = typeof REPORT_CATEGORIES[number];
export type CategoryTotals = Record<ReportCategory, number>;

export interface ReportRosterEmployee {
  employee_id: string;
  full_name: string;
  code: string;
  /** Penempatan terakhir dalam irisan masa kerja dan tahun laporan. */
  department_id: string | null;
  departments: string[];
}

export interface ReportRow {
  employee_id: string;
  date: string;
  fraction: number;
  department_id: string;
  source: string;
  request_id: string;
  category: ReportCategory;
  type_name: string;
  full_name: string;
  code: string;
}

export interface MonthlyEmployee {
  employee_id: string;
  name: string;
  code: string;
  months: CategoryTotals[];
  totals: CategoryTotals;
}

export interface MonthlyReport {
  groups: { department: string; employees: MonthlyEmployee[] }[];
  totals: CategoryTotals;
  details: ReportRow[];
  departments: string[];
}

const standardDepartments: readonly string[] = ["EUNIKE", "EUREKA", "SK", "RSK"];
const unassigned = "Belum ada departemen";
const collator = new Intl.Collator("id", { numeric: true });

function departmentRank(department: string) {
  if (department === unassigned) return standardDepartments.length + 1;
  const index = standardDepartments.indexOf(department);
  return index === -1 ? standardDepartments.length : index;
}

function compareDepartments(a: string, b: string) {
  return departmentRank(a) - departmentRank(b) || collator.compare(a, b);
}

function emptyTotals(): CategoryTotals {
  return { IZIN: 0, SAKIT: 0, CUTI: 0 };
}

export function buildMonthlyReport(
  roster: readonly ReportRosterEmployee[],
  rows: readonly ReportRow[],
  department = "",
  category: ReportCategory | "" = "",
): MonthlyReport {
  const departments = new Set<string>(standardDepartments);
  const employeesWithUnitDays = new Set<string>();
  const rosterIds = new Set(roster.map((person) => person.employee_id));
  for (const day of rows) {
    if (!rosterIds.has(day.employee_id)) continue;
    departments.add(day.department_id);
    // Sebuah transaksi lama dapat menyimpan unit yang penempatannya telah dikoreksi.
    if (day.department_id === department) employeesWithUnitDays.add(day.employee_id);
  }

  const groups = new Map<string, MonthlyEmployee[]>();
  const byId = new Map<string, MonthlyEmployee>();
  for (const person of roster) {
    for (const unit of person.departments) departments.add(unit);
    if (person.department_id) departments.add(person.department_id);
    if (
      department && department !== person.department_id &&
      !person.departments.includes(department) && !employeesWithUnitDays.has(person.employee_id)
    ) continue;

    const employee: MonthlyEmployee = {
      employee_id: person.employee_id,
      name: person.full_name,
      code: person.code,
      months: REPORT_MONTHS.map(emptyTotals),
      totals: emptyTotals(),
    };
    byId.set(person.employee_id, employee);
    const unit = department || person.department_id || unassigned;
    let members = groups.get(unit);
    if (!members) {
      members = [];
      groups.set(unit, members);
    }
    members.push(employee);
  }

  const totals = emptyTotals();
  const details: ReportRow[] = [];
  for (const day of rows) {
    const employee = byId.get(day.employee_id);
    if (
      !employee || (department && day.department_id !== department) ||
      (category && day.category !== category)
    ) continue;
    const month = Number(day.date.slice(5, 7)) - 1;
    employee.months[month][day.category] += day.fraction;
    employee.totals[day.category] += day.fraction;
    totals[day.category] += day.fraction;
    details.push(day);
  }
  return {
    departments: [...departments].sort(compareDepartments),
    groups: [...groups.entries()]
      .sort(([a], [b]) => compareDepartments(a, b))
      .map(([unit, employees]) => ({
        department: unit,
        employees: employees.sort((a, b) => collator.compare(a.name, b.name) || collator.compare(a.code, b.code)),
      })),
    totals,
    details,
  };
}
