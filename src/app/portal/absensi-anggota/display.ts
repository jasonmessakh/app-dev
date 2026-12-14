import type { ParticipantKind } from "@/lib/member-attendance";

export const kindLabels: Record<ParticipantKind,string> = {
  child: "Anak", teacher: "Guru", companion: "Pendamping", member: "Anggota", officer: "Pengurus",
};

const formatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long", year: "numeric",
});
const clock = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export const showDate = (date: string) => formatter.format(new Date(date + "T00:00:00+07:00"));
export const showTime = (date: Date) => clock.format(date) + " WIB";
export const home = "/portal/absensi-anggota";
