import type { SortQuery } from "@/lib/admin-sort";
import { readSort } from "@/lib/admin-sort";
import { statusLabels } from "./domain";
import { pool } from "./db";
import { correctionBalanceSummary } from "./correction-balance";
import type { ReportRosterEmployee, ReportRow } from "./monthly-report";
import { canReview, ensure, isPortalReviewer, today, type Actor } from "./domain";
import type { CategoryTotals } from "./monthly-report";

export { hasHrPortalAccess, isPortalReviewer } from "./domain";

const requestSummarySql = `SELECT r.id, r.employee_id, r.assigned_approver, r.start_date, r.end_date,
  r.status, r.source, r.segment, r.version, r.created_at,
  EXISTS (SELECT 1 FROM hr_request_correction correction WHERE correction.request_id = r.id) AS corrected,
  r.snapshot->>'total' AS total,
  p.full_name, t.name AS type_name, t.category, e.code
  FROM hr_request r
  JOIN hr_employee e ON e.id = r.employee_id
  JOIN profile p ON p.id = e.profile_id
  JOIN hr_leave_type t ON t.id = r.type_id`;

interface PortalRequest {
  id: string;
  employee_id: string;
  assigned_approver: string | null;
  start_date: string;
  end_date: string;
  status: string;
  source: string;
  segment: string;
  version: number;
  corrected: boolean;
  created_at: string;
  total: string;
  full_name: string;
  type_name: string;
  category: string;
  code: string;
}

interface RequestPage {
  items: PortalRequest[];
  page: number;
  pageCount: number;
  total: number;
}

function requireLinkedActor(actor: Actor): string {
  ensure(actor.employee_id && actor.roles.length && !actor.must_change_password,
    "Akses pegawai diperlukan.");
  return actor.employee_id;
}

const mineFilter = "r.employee_id = $1";

function reviewFilter(actor: Actor): string {
  ensure(isPortalReviewer(actor), "Akses pemeriksa diperlukan.");
  const otherPending = "r.employee_id <> $1 AND r.status IN ('PENDING','CANCEL_REQUESTED')";
  return actor.roles.includes("HRD") ? otherPending : otherPending + " AND r.assigned_approver = $1";
}

export async function reviewCount(actor: Actor): Promise<number> {
  const filter = reviewFilter(actor);
  const { rows } = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM hr_request r WHERE ${filter}`, [actor.employee_id]);
  return rows[0].total;
}

async function requestPage(employeeId: string, filter: string, page: number, pageSize: number) {
  const requested = Number.isSafeInteger(page) && page > 0 ? Math.min(page, 2147483647) : 1;
  ensure(Number.isInteger(pageSize) && pageSize >= 1 && pageSize <= 100, "Ukuran halaman tidak valid.");
  // Use a single statement so a concurrent decision cannot change the count between reads.
  const { rows } = await pool.query<RequestPage>(`
    WITH counts AS (
      SELECT COUNT(*)::int AS total FROM hr_request r WHERE ${filter}
    ), pages AS (
      SELECT total, GREATEST(1, CEIL(total::numeric / $3::int)::int) AS page_count FROM counts
    ), bounds AS (
      SELECT total, page_count, LEAST($2::int, page_count) AS page FROM pages
    ), items AS (
      ${requestSummarySql}
      WHERE ${filter} ORDER BY r.created_at DESC, r.id DESC
      LIMIT $3 OFFSET (SELECT (page - 1)::bigint * $3::int FROM bounds)
    )
    SELECT total, page, page_count AS "pageCount",
      (SELECT COALESCE(jsonb_agg(to_jsonb(items) ORDER BY created_at DESC, id DESC), '[]'::jsonb)
       FROM items) AS items FROM bounds
  `, [employeeId, requested, pageSize]);
  return rows[0];
}

export async function personalRequests(actor: Actor, page = 1, pageSize = 20) {
  return requestPage(requireLinkedActor(actor), mineFilter, page, pageSize);
}

export async function reviewQueue(actor: Actor, page = 1, pageSize = 20) {
  const filter = reviewFilter(actor);
  return requestPage(requireLinkedActor(actor), filter, page, pageSize);
}

export async function supervisorHistory(actor: Actor, page = 1) {
  ensure(actor.roles.includes("ATASAN_1"), "Akses atasan diperlukan.");
  return requestPage(requireLinkedActor(actor), "r.assigned_approver = $1 AND r.employee_id <> $1", page, 20);
}

export async function personalBalance(actor: Actor, asOf = today()) {
  const employee = requireLinkedActor(actor);
  const year = Number(asOf.slice(0, 4));
  const { balances, available, correctionDebt } = await correctionBalanceSummary(pool, employee, asOf);
  const valid = balances.filter(b => b.bucket === "FREE" && b.year <= year && b.usable_until >= asOf);
  const current = balances.find(b => b.bucket === "FREE" && b.year === year);
  return {
    year, balances,
    available, correctionDebt, correctionSettled: current?.settledThisTerm ?? 0,
    carryover: valid.reduce((sum, b) => b.year < year ? sum + b.available : sum, 0),
    grant: current?.granted ?? null,
    used: current?.used ?? 0,
    reserved: current?.reserved ?? 0,
    mandatory: balances.find(b => b.year === year && b.bucket === "MANDATORY")?.used ?? 0,
  };
}

export async function requestsFor(
  actor: Actor,
  scope: "mine" | "approval" | "hr" = "mine",
) {
  ensure(
    scope !== "hr" || actor.roles.includes("HRD"),
    "Akses HRD diperlukan.",
  );
  ensure(
    scope !== "approval" || actor.roles.includes("ATASAN_1"),
    "Akses atasan diperlukan.",
  );
  const where =
    scope === "mine"
      ? "r.employee_id=$1"
      : scope === "approval"
        ? "r.assigned_approver=$1"
        : "$1::uuid IS NOT NULL";
  return (
    await pool.query(
      `${requestSummarySql} WHERE ${where} ORDER BY r.created_at DESC LIMIT 500`,
      [actor.employee_id],
    )
  ).rows;
}
const hrdRequestColumns = new Map([
  ["employee", "lower(p.full_name)"], ["type", "lower(t.name)"],
  ["start", "r.start_date"], ["end", "r.end_date"], ["days", "(r.snapshot->>'total')::numeric"],
  ["source", "CASE WHEN r.source = 'MANDATORY' THEN 'Cuti wajib' ELSE 'Pengajuan pribadi' END"],
  ["status", "COALESCE($2::jsonb ->> r.status::text, r.status::text)"],
]);

export async function hrdRequests(actor: Actor, query: SortQuery, pending: boolean) {
  ensure(actor.roles.includes("HRD"), "Akses HRD diperlukan.");
  const { key, dir } = readSort(query, pending ? "pending" : "requests");
  const column = hrdRequestColumns.get(key);
  const byField = column ? `${column} ${dir === "desc" ? "DESC" : "ASC"} NULLS LAST, ` : "";
  const statuses = pending ? "AND r.status IN ('PENDING','CANCEL_REQUESTED')" : "";
  const args = key === "status" ? [actor.employee_id, JSON.stringify(statusLabels)] : [actor.employee_id];
  return (await pool.query<PortalRequest>(`
    ${requestSummarySql} WHERE $1::uuid IS NOT NULL ${statuses}
    ORDER BY ${byField}r.created_at DESC, r.id DESC LIMIT 500
  `, args)).rows;
}

export interface RequestCorrectionRecord {
  id: string;
  request_version: number;
  actor_name: string;
  reason: string;
  created_at: Date;
  previous_type_id: string;
  previous_type_name: string;
  previous_segment: string;
  previous_deduction: number;
  next_type_id: string;
  next_type_name: string;
  next_segment: string;
  next_deduction: number;
}

export async function requestDetail(actor: Actor, id: string) {
  const r = (
    await pool.query(
      "SELECT r.*,p.full_name,t.name type_name FROM hr_request r JOIN hr_employee e ON e.id=r.employee_id JOIN profile p ON p.id=e.profile_id JOIN hr_leave_type t ON t.id=r.type_id WHERE r.id=$1",
      [id],
    )
  ).rows[0];
  ensure(r, "Permohonan tidak ditemukan.");
  ensure(
    r.employee_id === actor.employee_id || canReview(actor, r),
    "Tidak berwenang melihat detail.",
  );
  const decisions = (
    await pool.query(
      "SELECT d.*,p.full_name FROM hr_decision d JOIN profile p ON p.id=d.actor_id WHERE request_id=$1 ORDER BY d.created_at",
      [id],
    )
  ).rows;
  const file = (
    await pool.query(
      "SELECT id,file_name,mime FROM hr_attachment WHERE request_id=$1",
      [id],
    )
  ).rows[0];
  const { rows: corrections } = await pool.query<RequestCorrectionRecord>(`
    SELECT c.id, c.request_version, c.reason, c.created_at, p.full_name AS actor_name,
      c.previous_type_id, c.previous_type_name, c.previous_segment,
      c.previous_deduction::float8 AS previous_deduction,
      c.next_type_id, c.next_type_name, c.next_segment, c.next_deduction::float8 AS next_deduction
    FROM hr_request_correction c
    JOIN profile p ON p.id = c.actor_id
    WHERE c.request_id = $1
    ORDER BY c.request_version`, [id]);
  return { request: r, decisions, file, corrections };
}
function yearDates(year: number) {
  ensure(
    Number.isInteger(year) && year >= 2020 && year <= 2100,
    "Tahun tidak valid.",
  );
  return [`${year}-01-01`, `${year}-12-31`];
}

function reportDates(actor: Actor, year: number) {
  ensure(actor.roles.includes("HRD"), "Akses HRD diperlukan.");
  return yearDates(year);
}

const effectiveDaysFilter = `r.status IN ('APPROVED','CANCEL_REQUESTED')
  AND d.date BETWEEN $1::date AND $2::date
  AND d.date >= e.starts_on AND (e.ends_on IS NULL OR d.date <= e.ends_on)`;

export async function personalStats(actor: Actor, year: number): Promise<CategoryTotals> {
  const employee = requireLinkedActor(actor);
  const { rows } = await pool.query<CategoryTotals>(`
    SELECT COALESCE(SUM(d.fraction) FILTER (WHERE t.category = 'CUTI'), 0)::float8 AS "CUTI",
           COALESCE(SUM(d.fraction) FILTER (WHERE t.category = 'SAKIT'), 0)::float8 AS "SAKIT",
           COALESCE(SUM(d.fraction) FILTER (WHERE t.category = 'IZIN'), 0)::float8 AS "IZIN"
    FROM hr_request_day d
    JOIN hr_request r ON r.id = d.request_id AND r.employee_id = d.employee_id
    JOIN hr_employee e ON e.id = d.employee_id
    JOIN hr_leave_type t ON t.id = r.type_id
    WHERE d.employee_id = $3 AND ${effectiveDaysFilter}`, [...yearDates(year), employee]);
  return rows[0];
}

export async function report(actor: Actor, year: number): Promise<ReportRow[]> {
  const dates = reportDates(actor, year);
  const { rows } = await pool.query<ReportRow>(`
    SELECT d.employee_id, d.date, d.fraction, d.department_id, r.source,
           r.id AS request_id, t.category, t.name AS type_name,
           COALESCE(NULLIF(TRIM(p.full_name), ''), e.code) AS full_name, e.code
    FROM hr_request_day d
    JOIN hr_request r ON r.id = d.request_id
    JOIN hr_leave_type t ON t.id = r.type_id
    JOIN hr_employee e ON e.id = d.employee_id
    JOIN profile p ON p.id = e.profile_id
    WHERE ${effectiveDaysFilter}
    ORDER BY d.date DESC, full_name, e.code, r.id
  `, dates);
  return rows;
}

export async function reportRoster(actor: Actor, year: number): Promise<ReportRosterEmployee[]> {
  const dates = reportDates(actor, year);
  const { rows } = await pool.query<ReportRosterEmployee>(`
    WITH employment AS (
      SELECT id, profile_id, code, GREATEST(starts_on, $1::date) AS first_day,
             LEAST(COALESCE(ends_on, $2::date), $2::date) AS last_day
      FROM hr_employee
      WHERE starts_on <= $2::date AND (ends_on IS NULL OR ends_on >= $1::date)
    ), assignment_periods AS (
      SELECT employee_id, department_id, effective_on,
             LEAD(effective_on) OVER (PARTITION BY employee_id ORDER BY effective_on) AS next_on
      FROM hr_assignment
      WHERE effective_on <= $2::date
    ), units AS (
      SELECT e.id, (array_agg(a.department_id ORDER BY a.effective_on DESC))[1] AS last_unit,
             array_agg(DISTINCT a.department_id ORDER BY a.department_id) AS departments
      FROM employment e
      JOIN assignment_periods a ON a.employee_id = e.id AND a.effective_on <= e.last_day
        AND (a.next_on IS NULL OR a.next_on > e.first_day)
      GROUP BY e.id
    )
    SELECT e.id AS employee_id, e.code,
           COALESCE(NULLIF(TRIM(p.full_name), ''), e.code) AS full_name,
           u.last_unit AS department_id, COALESCE(u.departments, ARRAY[]::text[]) AS departments
    FROM employment e
    JOIN profile p ON p.id = e.profile_id
    LEFT JOIN units u ON u.id = e.id
    WHERE u.id IS NOT NULL OR EXISTS (
      SELECT 1 FROM profile_role pr WHERE pr.profile_id = e.profile_id
        AND pr.role_code IN ('karyawan','atasan_1','atasan_2','hrd')
    ) OR EXISTS (
      SELECT 1 FROM hr_request_day d JOIN hr_request r ON r.id = d.request_id
      WHERE d.employee_id = e.id AND d.date BETWEEN e.first_day AND e.last_day
        AND r.status IN ('APPROVED','CANCEL_REQUESTED')
    )
    ORDER BY full_name, e.code
  `, dates);
  return rows;
}
