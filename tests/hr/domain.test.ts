import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allocate,
  dateRange,
  canReview,
  segmentsOverlap,
  isHourly, reportedDayAmount, requestSegments, segmentFraction,
  type Balance,
  type Actor,
} from "../../src/hr/domain";
const balance = (
  id: string,
  year: number,
  available: number,
  usable_until: string,
): Balance => ({
  id,
  year,
  available,
  usable_until,
  bucket: "FREE",
  reserved: 0,
  used: 0,
  expired: 0,
});
test("rentang inklusif dan tanggal tidak nyata ditolak", () => {
  assert.equal(dateRange("2026-11-06", "2026-11-10").length, 5);
  assert.throws(() => dateRange("2026-02-30", "2026-03-01"));
  assert.throws(() => dateRange("2027-01-01", "2026-01-01"));
});
test("saldo paling cepat hangus didahulukan", () => {
  assert.deepEqual(
    allocate(
      [{ date: "2027-02-01", amount: 3, department: "EUNIKE", reason: "" }],
      [
        balance("old", 2026, 2, "2027-03-31"),
        balance("new", 2027, 8, "2028-03-31"),
      ],
      "2027-01-01",
    ),
    [
      { entitlement_id: "old", amount: 2 },
      { entitlement_id: "new", amount: 1 },
    ],
  );
});
test("saldo kedaluwarsa tidak mendanai tanggal masa depan", () => {
  assert.throws(() =>
    allocate(
      [{ date: "2027-04-01", amount: 1, department: "SK", reason: "" }],
      [balance("old", 2026, 8, "2027-03-31")],
      "2027-02-01",
    ),
  );
});
test("rentang melintasi expiry dibagi per tanggal", () => {
  const days = ["2027-03-31", "2027-04-01"].map((date) => ({
    date,
    amount: 1,
    department: "EUNIKE",
    reason: "",
  }));
  assert.deepEqual(
    allocate(
      days,
      [
        balance("old", 2026, 2, "2027-03-31"),
        balance("new", 2027, 8, "2028-03-31"),
      ],
      "2027-01-01",
    ),
    [
      { entitlement_id: "old", amount: 1 },
      { entitlement_id: "new", amount: 1 },
    ],
  );
});
test("hak tahun depan tidak dapat dipakai pada tahun sebelumnya", () => {
  assert.throws(() =>
    allocate(
      [{ date: "2026-12-01", amount: 1, department: "SK", reason: "" }],
      [balance("future", 2027, 8, "2028-03-31")],
      "2026-11-01",
    ),
  );
});
test("HRD tidak dapat menyetujui sendiri dan superadmin tidak mewarisi HRD", () => {
  const u: Actor = {
    id: "u",
    employee_id: "e",
    full_name: "Test",
    roles: ["HRD"],
    must_change_password: false,
  };
  assert.equal(
    canReview(u, { employee_id: "e", assigned_approver: null }),
    false,
  );
  assert.equal(
    canReview(
      { ...u, roles: ["SUPERADMIN"] },
      { employee_id: "other", assigned_approver: null },
    ),
    false,
  );
});
test("atasan hanya dapat memutuskan penugasan sendiri", () => {
  const u: Actor = {
    id: "u",
    employee_id: "e",
    full_name: "Test",
    roles: ["ATASAN_1"],
    must_change_password: false,
  };
  assert.equal(
    canReview(u, { employee_id: "other", assigned_approver: "e" }),
    true,
  );
  assert.equal(
    canReview(u, { employee_id: "other", assigned_approver: "another" }),
    false,
  );
});
test("setengah hari berlawanan tidak overlap", () => {
  assert.equal(segmentsOverlap("AM", "PM"), false);
  assert.equal(segmentsOverlap("FULL", "PM"), true);
  assert.equal(segmentsOverlap("AM", "AM"), true);
});

test("durasi jam, nilai laporan, dan potongan disimpan terpisah", () => {
  assert.deepEqual(requestSegments.map(segmentFraction), [1, 0.5, 0.5, 0.25, 0.5]);
  assert.deepEqual(requestSegments.filter(isHourly), ["H2", "H4"]);
  assert.equal(reportedDayAmount(0, false), 0);
  assert.equal(reportedDayAmount(0.25, false), 1);
  assert.equal(reportedDayAmount(0.5, false), 1);
  assert.equal(reportedDayAmount(0.5, true), 0.5);
  assert.equal(segmentsOverlap("H2", "PM"), true);
  assert.equal(segmentsOverlap("H4", "H2"), true);
});
