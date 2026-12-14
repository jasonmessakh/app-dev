export class BusinessError extends Error {}
export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new BusinessError(message);
}
export type Role = "SUPERADMIN" | "KARYAWAN" | "ATASAN_1" | "ATASAN_2" | "HRD";
export interface Actor {
  id: string;
  employee_id: string | null;
  full_name: string;
  roles: Role[];
  must_change_password: boolean;
}
type LinkedActor = Actor & { employee_id: string };

export function hasHrPortalAccess(actor: Actor | null): actor is LinkedActor {
  return Boolean(actor?.employee_id && !actor.must_change_password &&
    actor.roles.some(role => ["KARYAWAN", "ATASAN_1", "ATASAN_2", "HRD"].includes(role)));
}

export function isPortalReviewer(actor: Actor | null): actor is LinkedActor {
  return hasHrPortalAccess(actor) &&
    (actor.roles.includes("HRD") || actor.roles.includes("ATASAN_1"));
}

export const requestSegments = ["FULL", "AM", "PM", "H2", "H4"] as const;
export type Segment = typeof requestSegments[number];

const fractions: Record<Segment, number> = { FULL: 1, AM: 0.5, PM: 0.5, H2: 0.25, H4: 0.5 };
export function segmentFraction(segment: Segment) {
  return fractions[segment];
}

export function isHourly(segment: string) {
  return segment === "H2" || segment === "H4";
}

// Laporan memakai satu unit per tanggal kerja untuk pengajuan bebas potongan.
export function reportedDayAmount(workAmount: number, deducts: boolean) {
  return workAmount > 0 && !deducts ? 1 : workAmount;
}

export interface Day {
  date: string;
  department: string;
  amount: number;
  workAmount?: number;
  reportAmount?: number;
  reason: string;
}
export interface Balance {
  id: string;
  year: number;
  bucket: string;
  usable_until: string;
  available: number;
  reserved: number;
  used: number;
  expired: number;
}
export function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function dateRange(start: string, end: string) {
  const valid = (s: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !isNaN(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s;
  ensure(
    valid(start) && valid(end) && end >= start,
    "Rentang tanggal tidak valid.",
  );
  const count = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  ensure(count <= 366, "Maksimal rentang 366 tanggal per pengajuan.");
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(start) + i * 86400000).toISOString().slice(0, 10),
  );
}
export function allocate(days: Day[], balances: Balance[], now: string, correctionDebt: ReadonlyMap<number, number> = new Map()) {
  // Entitlement columns store up to two decimal places. Allocate integer hundredths.
  const remaining = new Map(balances.map((b) => [b.id, Math.round(b.available * 100)]));
  const result = new Map<string, number>();
  for (const day of days.filter((d) => d.amount > 0)) {
    let need = Math.round(day.amount * 100);
    const year = Number(day.date.slice(0, 4));
    const eligible = balances.filter(b =>
      b.bucket === "FREE" && b.year <= year && b.usable_until >= day.date && b.usable_until >= now,
    ).sort((a, b) => a.usable_until.localeCompare(b.usable_until));
    // Debt paid out of a pre-issued later year's quota still counts against
    // spendable leave until that year starts. Each request day uses its own term.
    const debt = correctionDebt.get(year) || 0;
    if (debt) {
      const spendable = eligible.reduce((sum, b) => sum + (remaining.get(b.id) || 0), 0) - Math.round(debt * 100);
      ensure(spendable >= need, `Saldo cuti tidak cukup untuk ${day.date} setelah memperhitungkan saldo minus koreksi.`);
    }
    for (const b of eligible) {
      const n = Math.min(need, remaining.get(b.id) || 0);
      if (n <= 0) continue;
      result.set(b.id, (result.get(b.id) || 0) + n);
      remaining.set(b.id, (remaining.get(b.id) || 0) - n);
      need -= n;
      if (!need) break;
    }
    ensure(
      need === 0,
      `Saldo cuti tidak cukup untuk ${day.date}. Saldo kedaluwarsa tidak dapat digunakan.`,
    );
  }
  return Array.from(result, ([entitlement_id, amount]) => ({
    entitlement_id,
    amount: amount / 100,
  }));
}
export function canReview(
  actor: Actor,
  request: { employee_id: string; assigned_approver: string | null },
) {
  return (
    actor.employee_id !== request.employee_id &&
    (actor.roles.includes("HRD") ||
      (actor.roles.includes("ATASAN_1") &&
        actor.employee_id === request.assigned_approver))
  );
}
export function segmentsOverlap(a: string, b: string) {
  // Durasi per jam tidak menyimpan jam mulai. Hanya pasangan AM/PM yang pasti terpisah.
  return !((a === "AM" && b === "PM") || (a === "PM" && b === "AM"));
}
export const statusLabels: Record<string, string> = {
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  WITHDRAWN: "Ditarik",
  CANCEL_REQUESTED: "Pembatalan diajukan",
  CANCELLED: "Dibatalkan",
};
