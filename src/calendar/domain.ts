import { canManageHr, canManageSk, hasHrAssignment, hasMemberAssignment } from "../lib/portal-roles";
import type { CurrentUser } from "../lib/auth";

export type CalendarMode = "personal" | "admin";
export type CalendarModule = "sk" | "hr";
export function calendarModuleAccess(user: Pick<CurrentUser, "roles" | "roleCodes">, mode: CalendarMode) {
  if (mode === "admin") return { sk: canManageSk(user), hr: canManageHr(user) };
  return {
    sk: hasMemberAssignment(user) || user.roles.includes("karyawan"),
    hr: hasHrAssignment(user),
  };
}

export type CalendarEvent = {
  id: string;
  module: CalendarModule;
  date: string;
  time: string | null;
  title: string;
  detail: string;
  // Only returned when the calendar audience can also use the source route.
  href: string | null;
};

export function jakartaDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Jakarta",
  }).format(now);
}

export function calendarLabel(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));
}

export function shiftDays(date: string, days: number) {
  const result = new Date(date + "T00:00:00Z");
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export type CalendarParams = { bulan?: string; hari?: string; modul?: string };

export function calendarWindow(params: CalendarParams, today: string) {
  const month = typeof params.bulan === "string" && /^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(params.bulan) ? params.bulan : today.slice(0, 7);
  const start = month + "-01";
  const next = shiftDays(start, 32).slice(0, 7) + "-01";
  const previous = shiftDays(start, -1).slice(0, 7);
  const validDay = typeof params.hari === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.hari) && params.hari >= start && params.hari <= shiftDays(next, -1);
  const day = validDay ? params.hari! : today.startsWith(month) ? today : start;
  const offset = (new Date(start + "T00:00:00Z").getUTCDay() + 6) % 7;
  return { month, start, previous, next, day, offset, days: Number(shiftDays(next, -1).slice(8)) };
}

export function calendarUrl(mode: CalendarMode, month: string, day?: string, module?: CalendarModule) {
  const params = new URLSearchParams({ bulan: month });
  if (day) params.set("hari", day);
  if (module) params.set("modul", module);
  return (mode === "admin" ? "/admin/kalender?" : "/kalender?") + params;
}

export function upcomingEvents(events: CalendarEvent[], now = new Date(), limit = 3) {
  const today = jakartaDate(now);
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const seen = new Set<string>();
  return events.filter(event => {
    if (event.date < today || (event.date === today && event.time && event.time < clock) || seen.has(event.id)) return false;
    seen.add(event.id);
    return true;
  }).slice(0, limit);
}
