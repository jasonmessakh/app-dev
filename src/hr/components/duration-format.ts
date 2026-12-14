import type { Segment } from "../domain";

export interface DurationOptions {
  full_day: boolean;
  half_day: boolean;
  two_hours: boolean;
  four_hours: boolean;
}

export const durationLabels: Record<Segment, string> = {
  FULL: "Sehari penuh",
  AM: "Setengah hari pagi",
  PM: "Setengah hari siang",
  H2: "2 jam",
  H4: "4 jam",
};

export function allowedDurations(rule: DurationOptions | undefined): Segment[] {
  const segments: Segment[] = [];
  if (rule?.full_day) segments.push("FULL");
  if (rule?.half_day) segments.push("AM", "PM");
  if (rule?.two_hours) segments.push("H2");
  if (rule?.four_hours) segments.push("H4");
  return segments;
}

const number = new Intl.NumberFormat("id-ID");

export function formatRequestDuration(segment: string, total: number | string | null) {
  switch (segment) {
    case "AM":
    case "PM":
    case "H2":
    case "H4":
      return durationLabels[segment];
    default:
      if (total == null || String(total).trim() === "" || !Number.isFinite(Number(total))) {
        return "Durasi belum tercatat";
      }
      return number.format(Number(total)) + " hari";
  }
}
