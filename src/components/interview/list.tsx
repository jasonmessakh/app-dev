import { SortMenu } from "@/components/admin-sort";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { registrationSK } from "@/db/schema";
import { interviewSchedule } from "@/db/schema-auth";
import { requireRole } from "@/lib/auth";



const tgl = (d: Date) => d.toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

export async function InterviewList({ desktop = false, query = {} }: { desktop?: boolean; query?: SortQuery }) {
  const root = desktop ? "/admin/wawancara" : "/wawancara";
  const u = await requireRole(desktop ? ["admin"] : ["interviewer"], root);
  const base = db.select({
    id: interviewSchedule.id, at: interviewSchedule.scheduledAt, mode: interviewSchedule.mode, location: interviewSchedule.location,
    link: interviewSchedule.meetingLink, status: interviewSchedule.status, suami: registrationSK.fullNameHusband, istri: registrationSK.fullNameWife,
    sk: registrationSK.pilihSK,
  }).from(interviewSchedule).innerJoin(registrationSK, eq(registrationSK.id, interviewSchedule.registrationSKID));
  const rows = await (desktop ? base : base.where(eq(interviewSchedule.interviewerId, u.id))).orderBy(asc(interviewSchedule.scheduledAt));

  const akan = rows.filter((r) => r.status === "terjadwal");
  const selesai = rows.filter((r) => r.status !== "terjadwal").reverse();

  const fields = {
    waktu: (r: typeof rows[number]) => r.at,
    pasangan: (r: typeof rows[number]) => [r.suami, r.istri].filter(Boolean).join(" "),
    sk: (r: typeof rows[number]) => r.sk,
    tempat: (r: typeof rows[number]) => r.mode === "online" ? "Online" : r.location,
    status: (r: typeof rows[number]) => r.status,
  };

  const Item = ({ r }: { r: (typeof rows)[number] }) => (
    <Link href={`${root}/${r.id}`} className={desktop
      ? "card block no-underline hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      : "card block active:scale-[0.99]"}>
      <p className="text-xs font-semibold text-blue-700">{tgl(r.at)}</p>
      <p className="mt-1 text-lg font-bold leading-tight">{r.suami ?? "-"} &amp; {r.istri ?? "-"}</p>
      <p className="mt-1 text-sm text-gray-500">{r.sk ?? ""}{r.mode === "online" ? " · Online" : r.location ? ` · ${r.location}` : ""}</p>
      {r.status !== "terjadwal" && <span className="mt-2 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold capitalize">{r.status}</span>}
    </Link>
  );

  return (
    <div className="space-y-5">
      <div><p className="text-sm text-gray-500">Jadwal wawancara</p><h1 className="text-2xl font-bold">{desktop ? "Semua wawancara" : u.name}</h1></div>
      {desktop && <SortMenu query={query} fields={[["waktu", "Waktu"], ["pasangan", "Pasangan"], ["sk", "SK"], ["tempat", "Tempat"], ["status", "Status"]]} />}
      <h2 className="text-lg font-bold">Akan datang ({akan.length})</h2>
      {akan.length ? <div className="space-y-3">{sortRows(akan, query, fields).map((r) => <Item key={r.id} r={r} />)}</div>
        : <p className="card text-sm text-gray-500">Belum ada jadwal wawancara.</p>}
      {selesai.length > 0 && (<>
        <h2 className="pt-2 text-lg font-bold">Selesai</h2>
        <div className="space-y-3">{sortRows(selesai, query, fields).map((r) => <Item key={r.id} r={r} />)}</div>
      </>)}
    </div>
  );
}
