import { redirect } from "next/navigation";
import { currentPortalEntrance, getCurrentUser, requireAdminPortal, type CurrentUser } from "@/lib/auth";
import { canUseAdminPortal, canManageHr } from "@/lib/portal-roles";
import { actorFromSession } from "@/hr/auth";
import { pool } from "@/hr/db";
import { calendarModuleAccess, type CalendarMode, type CalendarModule, type CalendarEvent } from "./domain";

export async function calendarUser(mode: CalendarMode) {
  if (mode === "admin") return requireAdminPortal("/admin/kalender");
  const user = await getCurrentUser();
  if (!user) redirect("/masuk/member?next=/kalender");
  if (user.mustChangePassword) redirect("/password?portal=" + await currentPortalEntrance());
  return user;
}

async function interviews(user: CurrentUser, allBranches: boolean, start: string, end: string) {
  const { rows } = await pool.query<CalendarEvent>(`
    SELECT 'wawancara:' || i.id AS id, 'sk' AS module,
           to_char(i.scheduled_at AT TIME ZONE 'Asia/Jakarta','YYYY-MM-DD') AS date,
           to_char(i.scheduled_at AT TIME ZONE 'Asia/Jakarta','HH24:MI') AS time,
           'Wawancara calon SK' AS title,
           concat_ws(' · ',nullif(r.pilih_sk,''),a.name,i.mode,nullif(i.location,'')) AS detail,
           CASE WHEN $4::boolean THEN '/admin/pendaftaran/' || r.id ELSE '/wawancara/' || i.id END AS href
    FROM interview_schedule i JOIN registration_sk r ON r.id=i.registration_sk_id
    JOIN auth_account a ON a.id=i.interviewer_id
    WHERE i.scheduled_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')
      AND i.scheduled_at < ($2::date::timestamp AT TIME ZONE 'Asia/Jakarta')
      AND i.status IN ('terjadwal','selesai') AND ($4::boolean OR i.interviewer_id=$3::uuid)
  `, [start, end, user.id, allBranches]);
  return rows;
}

async function sessions(mode: CalendarMode, start: string, end: string) {
  const { rows } = await pool.query<CalendarEvent>(`
    SELECT 'absensi-sk:' || s.id AS id, 'sk' AS module,
           to_char(s.starts_at AT TIME ZONE 'Asia/Jakarta','YYYY-MM-DD') AS date,
           to_char(s.starts_at AT TIME ZONE 'Asia/Jakarta','HH24:MI') AS time,
           s.title AS title, concat_ws(' · ','Absensi calon SK',coalesce(nullif(s.sk,''),'Semua cabang'),nullif(s.location,'')) AS detail,
           $3::text || s.id AS href
    FROM attendance_session s
    WHERE s.starts_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')
      AND s.starts_at < ($2::date::timestamp AT TIME ZONE 'Asia/Jakarta')
  `, [start, end, mode === "admin" ? "/admin/absensi/" : "/staf/absensi/"]);
  return rows;
}

async function groupMeetings(user: CurrentUser, mode: CalendarMode, start: string, end: string) {
  const admin = mode === "admin" && user.roles.includes("admin");
  if (!admin && !user.profileId) return [];
  const { rows } = await pool.query<CalendarEvent>(`
    SELECT 'pertemuan:' || m.id AS id, 'sk' AS module, m.meeting_date::text AS date,
      to_char(m.opens_at AT TIME ZONE 'Asia/Jakarta','HH24:MI') AS time, m.title AS title,
      CASE WHEN m.kind='bor' THEN 'Pertemuan kelas BOR' ELSE 'Pertemuan dengan absensi QR' END AS detail,
      CASE WHEN $4 AND m.kind='qr' THEN '/admin/pertemuan/qr/' || m.id
        WHEN $4 THEN '/admin/pertemuan'
        WHEN m.kind='bor' AND permitted.officer THEN '/portal/bor/sesi/' || m.id
        WHEN m.kind='qr' AND permitted.group_officer THEN '/portal/absensi-anggota'
        WHEN m.kind='qr' AND permitted.participant THEN '/portal/scan-qr'
      END AS href
    FROM sk_meeting m CROSS JOIN LATERAL (
      SELECT EXISTS(SELECT 1 FROM absensi_sesi s JOIN absensi a ON a.sesi_id=s.id
        JOIN profile_group pg ON pg.id=a.source_profile_group_id AND pg.profile_id=a.profile_id
        JOIN "group" g ON g.id=pg.group_id AND g.is_active
        WHERE s.meeting_id=m.id AND s.cancelled_at IS NULL AND a.profile_id=$3 AND pg.status='Aktif') AS participant,
        EXISTS(SELECT 1 FROM bor_class_officer o JOIN bor_class b ON b.id=o.class_id AND b.is_active
          JOIN bor_class_member cm ON cm.class_id=b.id JOIN profile_group src ON src.id=cm.profile_group_id
          JOIN profile_group op ON op.group_id=src.group_id AND op.profile_id=o.profile_id
          JOIN "group" g ON g.id=op.group_id AND g.is_active
          WHERE o.class_id=m.bor_class_id AND o.profile_id=$3 AND op.is_pengurus AND op.status='Aktif'
            AND src.status='Aktif' AND (src.is_anggota OR src.is_pengurus)) AS officer,
        EXISTS(SELECT 1 FROM absensi_sesi s JOIN profile_group pg ON pg.group_id=s.group_id
          JOIN "group" g ON g.id=pg.group_id AND g.is_active
          WHERE s.meeting_id=m.id AND s.cancelled_at IS NULL AND pg.profile_id=$3
          AND pg.is_pengurus AND pg.status='Aktif') AS group_officer
    ) permitted
    WHERE m.meeting_date >= $1::date AND m.meeting_date < $2::date AND m.cancelled_at IS NULL
      AND ($4 OR permitted.participant OR (m.kind='bor' AND permitted.officer)
        OR (m.kind='qr' AND permitted.group_officer))`, [start,end,user.profileId,admin]);
  return rows;
}

async function leaveDays(user: CurrentUser, mode: CalendarMode, start: string, end: string) {
  const admin = mode === "admin" && canManageHr(user);
  const actor = await actorFromSession(user);
  if (!admin && !actor?.employee_id) return [];
  const manager = mode === "personal" && Boolean(actor?.roles.some(r => r === "ATASAN_1" || r === "ATASAN_2"));
  const hrd = mode === "admin" && user.roleCodes.includes("hrd");
  const { rows } = await pool.query<CalendarEvent>(`
    SELECT 'hr:' || r.id AS id, 'hr' AS module, to_char(d.date,'YYYY-MM-DD') AS date, NULL::text AS time,
           CASE WHEN $6::boolean OR e.id=$3::uuid THEN t.name ELSE 'Tidak tersedia' END AS title,
           concat_ws(' · ',p.full_name,CASE r.segment WHEN 'AM' THEN 'Pagi' WHEN 'PM' THEN 'Siang' WHEN 'H2' THEN '2 jam' WHEN 'H4' THEN '4 jam' ELSE 'Sepanjang hari' END) AS detail,
           NULL::text AS href
    FROM hr_request_day d JOIN hr_request r ON r.id=d.request_id
    JOIN hr_employee e ON e.id=r.employee_id JOIN profile p ON p.id=e.profile_id
    JOIN hr_leave_type t ON t.id=r.type_id
    WHERE d.date >= $1::date AND d.date < $2::date
      AND r.status IN ('APPROVED','CANCEL_REQUESTED')
      AND ($4::boolean OR e.id=$3::uuid OR ($5::boolean AND EXISTS (
        SELECT 1 FROM hr_reporting_line l WHERE l.employee_id=e.id AND l.manager_id=$3::uuid)))
  `, [start, end, actor?.employee_id ?? null, admin, manager, hrd]);
  return rows;
}

// A source grants the query scope before its SQL is issued. Form and URL parameters cannot grant an audience.
export async function calendarEvents(user: CurrentUser, mode: CalendarMode, start: string, end: string, filter?: CalendarModule) {
  if (user.mustChangePassword || (mode === "admin" && !canUseAdminPortal(user))) return [];
  const access = calendarModuleAccess(user, mode);
  const adminSk = mode === "admin" && access.sk;
  const personal = mode === "personal";
  const sources: Promise<CalendarEvent[]>[] = [];
  if (filter !== "hr" && (personal || user.roles.includes("admin"))) sources.push(groupMeetings(user,mode,start,end));
  if (filter !== "hr" && access.sk) {
    if (adminSk || (personal && user.roles.includes("interviewer"))) sources.push(interviews(user, adminSk, start, end));
    if (adminSk || (personal && user.roles.includes("karyawan"))) sources.push(sessions(mode, start, end));
  }
  if (filter !== "sk" && access.hr) sources.push(leaveDays(user, mode, start, end));
  return (await Promise.all(sources)).flat().sort((a, b) => a.date.localeCompare(b.date) ||
    (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title, "id") || a.id.localeCompare(b.id));
}
