import type { AttendancePolicy, FamilyLink, Guest, ParticipantKind } from "../lib/member-attendance";

export type Entry = {
  profileId: string; name: string; present: boolean | null; note: string | null; reason: string | null;
  kind?: ParticipantKind | null; familyId?: string | null;
};
export type Meeting = {
  id: string; date: string; sequence: number; title: string | null; entries: Entry[];
  policy?: AttendancePolicy | null; familyLinks?: FamilyLink[]; guests?: Guest[];
};
export type Cell = "Hadir" | "Tidak hadir" | "Belum dicatat" | "Di luar daftar";
export const percentText = (ratio: number) => ratio.toLocaleString("id-ID", { style: "percent", maximumFractionDigits: 2 });

export function memberStanding(present: number, eligible: number, incomplete: boolean) {
  if (!eligible || incomplete) return { ratio: null, label: "Belum lengkap" } as const;
  return { ratio: present / eligible, label: 5 * present >= 3 * eligible ? "Aman" : "Perlu tindak lanjut" } as const;
}

// Input is the chronological sequence of counted group sessions, including the frozen roster of each.
export function semesterMatrix(meetings: Meeting[], numbers?: ReadonlyMap<string, number>) {
  const people = new Map<string, { id: string; name: string; cells: Cell[]; present: number; eligible: number; incomplete: boolean }>();
  const columns = meetings.map((meeting, col) => {
    const pending = meeting.entries.filter(e => e.present === null).length;
    const attended = meeting.entries.filter(e => e.present === true).length;
    for (const entry of meeting.entries) {
      let person = people.get(entry.profileId);
      if (!person) {
        person = { id: entry.profileId, name: entry.name, cells: Array<Cell>(meetings.length).fill("Di luar daftar"), present: 0, eligible: 0, incomplete: false };
        people.set(entry.profileId, person);
      }
      person.name = entry.name;
      person.cells[col] = attendanceText(entry.present);
      person.present += Number(entry.present === true);
      person.eligible++;
      person.incomplete ||= pending > 0;
    }
    return { id: meeting.id, number: numbers?.get(meeting.id) ?? col + 1, date: meeting.date, sequence: meeting.sequence, title: meeting.title, attended, total: meeting.entries.length, pending };
  });
  const members = Array.from(people.values(), person => ({
    ...person, ...memberStanding(person.present, person.eligible, person.incomplete),
  })).sort((a, b) => a.name.localeCompare(b.name, "id") || a.id.localeCompare(b.id));
  return { columns, members, incompleteCount: columns.filter(c => c.pending > 0).length };
}
export type SemesterMatrix = ReturnType<typeof semesterMatrix>;

export const attendanceText = (present: boolean | null): Cell =>
  present === true ? "Hadir" : present === false ? "Tidak hadir" : "Belum dicatat";

const sectionLabels = {
  legacy: "Anggota · sesi lama", child: "Anak", teacher: "Guru", classCombined: "Anak dan Guru", companion: "Pendamping",
  member: "Anggota", officer: "Pengurus",
};
type SectionKey = keyof typeof sectionLabels;

function sessionSections(meeting: Meeting): SectionKey[] {
  const policy = meeting.policy;
  if (!policy) return ["legacy"];
  const sections: SectionKey[] = [];
  if (policy.childClass && policy.includeOfficers && !policy.splitOfficers) {
    sections.push("classCombined");
  } else {
    sections.push(policy.childClass ? "child" : "member");
    if (policy.includeOfficers && policy.splitOfficers) sections.push(policy.childClass ? "teacher" : "officer");
  }
  if (policy.trackCompanions) sections.push("companion");
  return sections;
}

export function familyAttendance(meeting: Meeting) {
  if (!meeting.policy?.trackCompanions) return [];
  const facts = new Map(meeting.entries.map(person => [person.profileId, person]));
  const linksByChild = new Map<string, FamilyLink[]>();
  for (const link of meeting.familyLinks ?? []) {
    const links = linksByChild.get(link.childProfileId) ?? [];
    links.push(link);
    linksByChild.set(link.childProfileId, links);
  }
  const guests = new Map(meeting.guests?.map(guest => [guest.childProfileId, guest.name]));
  const families = new Map<string, Entry[]>();
  for (const child of meeting.entries.filter(entry => entry.kind === "child")) {
    const familyKey = child.familyId ?? child.profileId;
    const siblings = families.get(familyKey) ?? [];
    siblings.push(child);
    families.set(familyKey, siblings);
  }
  return [...families.values()].flat().map(child => {
    const parents = (linksByChild.get(child.profileId) ?? []).flatMap(link => {
      const parent = facts.get(link.companionProfileId);
      return parent ? [{ role: link.role, name: parent.name, status: attendanceText(parent.present) }] : [];
    });
    return { childId: child.profileId, child: child.name, status: attendanceText(child.present),
      parents, guest: guests.get(child.profileId) ?? null };
  });
}
export type FamilyAttendanceRow = ReturnType<typeof familyAttendance>[number] & {
  meetingId: string; number: number; date: string;
};

export function parentAttendanceText(row: FamilyAttendanceRow, role: FamilyLink["role"]) {
  return row.parents.filter(parent => parent.role === role)
    .map(parent => `${parent.name} (${parent.status})`).join(", ");
}

export function semesterReport(meetings: Meeting[]) {
  const numbers = new Map(meetings.map((m, i) => [m.id, i + 1]));
  const buckets = new Map<SectionKey, Meeting[]>();
  const families: FamilyAttendanceRow[] = [];
  for (const meeting of meetings) {
    for (const key of sessionSections(meeting)) {
      const bucket = buckets.get(key) ?? [];
      const entries = key === "legacy" ? meeting.entries : meeting.entries.filter(entry =>
        key === "classCombined" ? entry.kind === "child" || entry.kind === "teacher" : entry.kind === key);
      bucket.push({ ...meeting, entries });
      buckets.set(key, bucket);
    }
    for (const row of familyAttendance(meeting)) {
      families.push({ ...row, meetingId: meeting.id, number: numbers.get(meeting.id)!, date: meeting.date });
    }
  }
  const sections = (Object.keys(sectionLabels) as SectionKey[]).flatMap(key => {
    const bucket = buckets.get(key);
    return bucket ? [{ key, label: sectionLabels[key], matrix: semesterMatrix(bucket, numbers) }] : [];
  });
  return { sections, families, legacyOnly: sections.length === 1 && sections[0].key === "legacy" };
}
export type SemesterReport = ReturnType<typeof semesterReport>;
