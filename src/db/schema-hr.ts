/**
 * Modul HR (Cuti / Izin / Sakit + Evaluasi). Diterjemahkan dari aplikasi Eunike Cuti Izin Sakit (001-init.sql).
 * Identitas memakai `profile` inti; login & peran memakai auth_session + profile_role.
 * View saldo `hr_balance` dibuat lewat drizzle/hr-view.sql.
 */
import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, jsonb, numeric, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { profile } from "./schema";

const id = () => uuid("id").primaryKey().defaultRandom();
const ts = (n: string) => timestamp(n, { withTimezone: true }).defaultNow().notNull();
const num = (n: string, p = 6) => numeric(n, { precision: p, scale: 2 });

/** Departemen = unit kerja karyawan (EUNIKE, EUREKA, SK, RSK). Beda dengan sk_cabang. */
export const hrDepartment = pgTable("hr_department", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  offDays: integer("off_days").array().notNull(), // 0=Minggu ... 6=Sabtu
  createdAt: ts("created_at"),
});

export const hrEmployee = pgTable("hr_employee", {
  id: id(),
  profileID: uuid("profile_id").notNull().unique().references(() => profile.id),
  code: text("code").notNull().unique(),
  startsOn: date("starts_on").notNull(),
  endsOn: date("ends_on"),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [check("hr_employee_dates_ck", sql`${t.endsOn} IS NULL OR ${t.endsOn} >= ${t.startsOn}`)]);

export const hrAssignment = pgTable("hr_assignment", {
  id: id(),
  employeeID: uuid("employee_id").notNull().references(() => hrEmployee.id),
  departmentID: text("department_id").notNull().references(() => hrDepartment.id),
  effectiveOn: date("effective_on").notNull(),
  createdAt: ts("created_at"),
}, (t) => [unique("hr_assignment_uq").on(t.employeeID, t.effectiveOn)]);

export const hrReportingLine = pgTable("hr_reporting_line", {
  employeeID: uuid("employee_id").primaryKey().references(() => hrEmployee.id),
  managerID: uuid("manager_id").notNull().references(() => hrEmployee.id),
  updatedAt: ts("updated_at"),
}, (t) => [check("hr_reporting_self_ck", sql`${t.employeeID} <> ${t.managerID}`)]);

export const hrCalendarYear = pgTable("hr_calendar_year", {
  year: integer("year").primaryKey(),
  verified: boolean("verified").default(false).notNull(),
  version: integer("version").default(1).notNull(),
}, (t) => [check("hr_calendar_year_ck", sql`${t.year} BETWEEN 2020 AND 2100`)]);

export const hrCalendarDay = pgTable("hr_calendar_day", {
  id: id(),
  date: date("date").notNull(),
  departmentID: text("department_id").references(() => hrDepartment.id), // null = semua departemen
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  source: text("source").notNull(),
  createdAt: ts("created_at"),
}, (t) => [
  unique("hr_calendar_day_uq").on(t.date, t.departmentID).nullsNotDistinct(),
  check("hr_calendar_day_kind_ck", sql`${t.kind} IN ('NATIONAL','FOUNDATION','COLLECTIVE')`),
]);

export const hrPolicy = pgTable("hr_policy", {
  id: id(),
  departmentID: text("department_id").notNull().references(() => hrDepartment.id),
  year: integer("year").notNull(),
  freeQuota: num("free_quota").notNull(),
  mandatoryQuota: num("mandatory_quota").notNull(),
  expiryDate: date("expiry_date").notNull(),
  version: integer("version").default(1).notNull(),
}, (t) => [
  unique("hr_policy_uq").on(t.departmentID, t.year),
  check("hr_policy_quota_ck", sql`${t.freeQuota} >= 0 AND ${t.mandatoryQuota} >= 0`),
  check("hr_policy_expiry_ck", sql`${t.expiryDate} >= make_date(${t.year}, 12, 31)`),
]);

export const hrLeaveType = pgTable("hr_leave_type", {
  id: text("id").primaryKey(), // ANNUAL, SICK_LIGHT, ...
  name: text("name").notNull(),
  category: text("category").notNull(),
  active: boolean("active").default(false).notNull(),
  deduction: text("deduction").default("NONE").notNull(),
  counting: text("counting").default("WORKING").notNull(),
  maxDays: num("max_days").default("30").notNull(),
  proofAfter: num("proof_after").default("0").notNull(),
  backdateDays: integer("backdate_days").default(0).notNull(),
  halfDay: boolean("half_day").default(false).notNull(),
  twoHours: boolean("two_hours").default(false).notNull(),
  fourHours: boolean("four_hours").default(false).notNull(),
  fullDay: boolean("full_day").default(true).notNull(),
  version: integer("version").default(1).notNull(),
}, (t) => [
  check("hr_leave_type_cat_ck", sql`${t.category} IN ('CUTI','SAKIT','IZIN')`),
  check("hr_leave_type_ded_ck", sql`${t.deduction} IN ('FREE','NONE')`),
  check("hr_leave_type_cnt_ck", sql`${t.counting} IN ('WORKING','CALENDAR')`),
  check("hr_leave_type_duration_ck", sql`NOT ${t.active} OR ${t.halfDay} OR ${t.twoHours} OR ${t.fourHours} OR ${t.fullDay}`),
  check("hr_leave_type_max_ck", sql`${t.maxDays} > 0 AND ${t.backdateDays} >= 0`),
]);

export const hrEntitlement = pgTable("hr_entitlement", {
  id: id(),
  employeeID: uuid("employee_id").notNull().references(() => hrEmployee.id),
  year: integer("year").notNull(),
  bucket: text("bucket").notNull(),
  usableUntil: date("usable_until").notNull(),
}, (t) => [
  unique("hr_entitlement_uq").on(t.employeeID, t.year, t.bucket),
  check("hr_entitlement_bucket_ck", sql`${t.bucket} IN ('FREE','MANDATORY')`),
]);

export const hrRequest = pgTable("hr_request", {
  id: id(),
  employeeID: uuid("employee_id").notNull().references(() => hrEmployee.id),
  typeID: text("type_id").notNull().references(() => hrLeaveType.id),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  fraction: numeric("fraction", { precision: 3, scale: 2 }).notNull(),
  segment: text("segment").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull(),
  source: text("source").default("PERSONAL").notNull(),
  assignedApprover: uuid("assigned_approver").references(() => hrEmployee.id),
  snapshot: jsonb("snapshot").notNull(),
  version: integer("version").default(1).notNull(),
  idempotencyKey: uuid("idempotency_key").notNull().unique(),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [
  index("hr_request_employee_status_idx").on(t.employeeID, t.status),
  index("hr_request_approver_idx").on(t.assignedApprover, t.status),
  check("hr_request_dates_ck", sql`${t.endDate} >= ${t.startDate}`),
  check("hr_request_fraction_ck", sql`${t.fraction} IN (0.25, 0.5, 1)`),
  check("hr_request_segment_ck", sql`${t.segment} IN ('FULL','AM','PM','H2','H4')`),
  check("hr_request_hours_ck", sql`CASE ${t.segment} WHEN 'H2' THEN ${t.startDate} = ${t.endDate} AND ${t.fraction} = 0.25 WHEN 'H4' THEN ${t.startDate} = ${t.endDate} AND ${t.fraction} = 0.5 ELSE ${t.fraction} IN (0.5, 1) END`),
  check("hr_request_status_ck", sql`${t.status} IN ('PENDING','APPROVED','REJECTED','WITHDRAWN','CANCEL_REQUESTED','CANCELLED')`),
  check("hr_request_source_ck", sql`${t.source} IN ('PERSONAL','MANDATORY')`),
]);

/** Riwayat aturan efektif pada setiap koreksi oleh Atasan 1. */
export const hrRequestCorrection = pgTable("hr_request_correction", {
  id: id(),
  requestID: uuid("request_id").notNull().references(() => hrRequest.id),
  requestVersion: integer("request_version").notNull(),
  actorID: uuid("actor_id").notNull().references(() => profile.id),
  reason: text("reason").notNull(),
  previousTypeID: text("previous_type_id").notNull().references(() => hrLeaveType.id),
  previousTypeName: text("previous_type_name").notNull(),
  previousSegment: text("previous_segment").notNull(),
  previousDeduction: num("previous_deduction", 7).notNull(),
  nextTypeID: text("next_type_id").notNull().references(() => hrLeaveType.id),
  nextTypeName: text("next_type_name").notNull(),
  nextSegment: text("next_segment").notNull(),
  nextDeduction: num("next_deduction", 7).notNull(),
  createdAt: ts("created_at"),
}, (t) => [
  unique("hr_correction_version_uq").on(t.requestID, t.requestVersion),
  check("hr_correction_reason_ck", sql`btrim(${t.reason}) <> ''`),
  check("hr_correction_previous_ck", sql`(${t.previousSegment} IN ('H2','H4') AND ${t.previousDeduction} = 0) OR (${t.previousSegment} IN ('AM','PM') AND ${t.previousDeduction} = 0.5) OR (${t.previousSegment} = 'FULL' AND ${t.previousDeduction} = 1)`),
  check("hr_correction_next_ck", sql`(${t.nextSegment} IN ('AM','PM') AND ${t.nextDeduction} = 0.5) OR (${t.nextSegment} = 'FULL' AND ${t.nextDeduction} = 1)`),
]);

/** Potongan koreksi efektif. Bagian yang didanai disimpan pada hr_allocation. */
export const hrCorrectionCharge = pgTable("hr_correction_charge", {
  requestID: uuid("request_id").primaryKey().references(() => hrRequest.id, { onDelete: "cascade" }),
  amount: num("amount", 7).notNull(),
}, (t) => [check("hr_correction_charge_ck", sql`${t.amount} >= 0 AND ${t.amount} <= 1`)]);

export const hrRequestDay = pgTable("hr_request_day", {
  id: id(),
  requestID: uuid("request_id").notNull().references(() => hrRequest.id),
  employeeID: uuid("employee_id").notNull().references(() => hrEmployee.id),
  date: date("date").notNull(),
  fraction: numeric("fraction", { precision: 3, scale: 2 }).notNull(),
  departmentID: text("department_id").notNull().references(() => hrDepartment.id),
}, (t) => [
  unique("hr_request_day_uq").on(t.requestID, t.date),
  index("hr_request_day_report_idx").on(t.date, t.departmentID),
  check("hr_request_day_fraction_ck", sql`${t.fraction} > 0 AND ${t.fraction} <= 1`),
]);

export const hrAllocation = pgTable("hr_allocation", {
  id: id(),
  requestID: uuid("request_id").notNull().references(() => hrRequest.id),
  entitlementID: uuid("entitlement_id").notNull().references(() => hrEntitlement.id),
  amount: num("amount").notNull(),
}, (t) => [unique("hr_allocation_uq").on(t.requestID, t.entitlementID), check("hr_allocation_amount_ck", sql`${t.amount} > 0`)]);

/** Buku besar saldo cuti: tidak pernah di-update, hanya ditambah. */
export const hrLeaveLedger = pgTable("hr_leave_ledger", {
  id: id(),
  entitlementID: uuid("entitlement_id").notNull().references(() => hrEntitlement.id),
  requestID: uuid("request_id").references(() => hrRequest.id),
  event: text("event").notNull(),
  availableDelta: num("available_delta", 7).default("0").notNull(),
  reservedDelta: num("reserved_delta", 7).default("0").notNull(),
  usedDelta: num("used_delta", 7).default("0").notNull(),
  expiredDelta: num("expired_delta", 7).default("0").notNull(),
  reason: text("reason").notNull(),
  actorID: uuid("actor_id").references(() => profile.id),
  createdAt: ts("created_at"),
}, (t) => [
  uniqueIndex("hr_ledger_uq").on(t.requestID, t.entitlementID, t.event)
    .where(sql`${t.event} NOT IN ('CORRECTION_CHARGE','CORRECTION_REFUND','CORRECTION_SETTLE')`),
  index("hr_ledger_entitlement_idx").on(t.entitlementID),
]);

export const hrDecision = pgTable("hr_decision", {
  id: id(),
  requestID: uuid("request_id").notNull().references(() => hrRequest.id),
  actorID: uuid("actor_id").notNull().references(() => profile.id),
  action: text("action").notNull(),
  note: text("note").notNull(),
  createdAt: ts("created_at"),
}, (t) => [index("hr_decision_request_idx").on(t.requestID)]);

/** Lampiran disimpan di storage; database hanya menyimpan kuncinya. */
export const hrAttachment = pgTable("hr_attachment", {
  id: id(),
  requestID: uuid("request_id").notNull().unique().references(() => hrRequest.id),
  fileKey: text("file_key").notNull(),
  fileName: text("file_name").notNull(),
  mime: text("mime").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: ts("created_at"),
}, (t) => [check("hr_attachment_size_ck", sql`${t.sizeBytes} <= 5242880`)]);

/** Cuti bersama yang dibebankan massal per departemen. */
export const hrMandatoryBatch = pgTable("hr_mandatory_batch", {
  id: id(),
  departmentID: text("department_id").notNull().references(() => hrDepartment.id),
  year: integer("year").notNull(),
  dates: date("dates").array().notNull(),
  actorID: uuid("actor_id").notNull().references(() => profile.id),
  createdAt: ts("created_at"),
});

/** Evaluasi staf per periode (pengganti z_eun_staff_evaluation). */
export const hrEvaluation = pgTable("hr_evaluation", {
  id: id(),
  employeeID: uuid("employee_id").notNull().references(() => hrEmployee.id),
  evaluatorID: uuid("evaluator_id").references(() => hrEmployee.id),
  periode: text("periode").notNull(), // YYYY-S1 | YYYY-S2
  nilaiAkhir: numeric("nilai_akhir", { precision: 5, scale: 2 }),
  status: text("status").default("draft").notNull(),
  catatan: text("catatan"),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [
  unique("hr_evaluation_uq").on(t.employeeID, t.periode),
  check("hr_evaluation_periode_ck", sql`${t.periode} ~ '^[0-9]{4}-S[12]$'`),
  check("hr_evaluation_status_ck", sql`${t.status} IN ('draft','diajukan','final')`),
]);

export const hrEvaluationItem = pgTable("hr_evaluation_item", {
  id: id(),
  evaluationID: uuid("evaluation_id").notNull().references(() => hrEvaluation.id, { onDelete: "cascade" }),
  objective: text("objective").notNull(),
  bobot: numeric("bobot", { precision: 5, scale: 2 }).notNull(),
  rating: numeric("rating", { precision: 4, scale: 2 }),
  catatan: text("catatan"),
  sorting: integer("sorting").default(0).notNull(),
}, (t) => [index("hr_evaluation_item_eval_idx").on(t.evaluationID)]);
