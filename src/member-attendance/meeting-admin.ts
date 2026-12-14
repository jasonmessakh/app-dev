import { createHash } from "node:crypto";
import { pool, transaction, type Db } from "../hr/db";
import type { CurrentUser } from "../lib/auth";

type AdminActor = Pick<CurrentUser, "id" | "roles" | "mustChangePassword" | "profileId">;
export type Target = { source: "meeting" | "session"; id: string };
export type AdminMeeting = Target & {
  kind: "qr" | "bor" | "manual"; title: string; date: string; cancelledAt: Date | null; reason: string | null; cancelledByName: string | null;
};
export class MeetingAdminError extends Error {}
const pageSize = 30;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function parseTarget(source: unknown, id: unknown): Target {
  if ((source !== "meeting" && source !== "session") || typeof id !== "string" || !uuid.test(id)) {
    throw new MeetingAdminError("Pertemuan tidak tersedia.");
  }
  return { source, id: id.toLowerCase() };
}

function requireAdmin(actor: AdminActor) {
  if (actor.mustChangePassword || !actor.roles.includes("admin")) {
    throw new MeetingAdminError("Pengelolaan pertemuan memerlukan Super Admin.");
  }
}

const catalog = `SELECT 'meeting'::text AS source,m.id,m.kind,m.title,m.meeting_date::text AS date,
    m.cancelled_at AS "cancelledAt",m.cancel_reason AS reason,
    (SELECT coalesce(nullif(trim(p.full_name),''),p.id::text) FROM profile p WHERE p.id=m.cancelled_by) AS "cancelledByName"
    FROM sk_meeting m
  UNION ALL
  SELECT 'session'::text,s.id,'manual',coalesce(nullif(s.nama,''),coalesce(nullif(g.group_name,''),'Grup') || ' · Sesi ' || s.sesi_ke_hari_ini),
    s.tanggal_wib::text,s.cancelled_at,s.cancel_reason,
    (SELECT coalesce(nullif(trim(p.full_name),''),p.id::text) FROM profile p WHERE p.id=s.cancelled_by)
    FROM absensi_sesi s JOIN "group" g ON g.id=s.group_id WHERE s.meeting_id IS NULL`;

export async function listAdminMeetings(actor: AdminActor, page = 1, filters: { q?: string; date?: string } = {}) {
  requireAdmin(actor);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000) throw new MeetingAdminError("Halaman tidak tersedia.");
  const q = filters.q?.trim() ?? "";
  const date = filters.date ?? "";
  if (date) {
    const parsed = new Date(date + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,10) !== date)
      throw new MeetingAdminError("Tanggal pertemuan tidak valid.");
  }
  const { rows } = await pool.query<AdminMeeting>(`SELECT * FROM (${catalog}) m
    WHERE ($4='' OR m.date=$4) AND ($3='' OR strpos(lower(m.title),lower($3))>0 OR EXISTS (
      SELECT 1 FROM absensi_sesi s JOIN "group" g ON g.id=s.group_id
      WHERE ((m.source='session' AND s.id=m.id) OR (m.source='meeting' AND s.meeting_id=m.id))
        AND strpos(lower(coalesce(g.group_name,'')),lower($3))>0
    ))
    ORDER BY date DESC,title,id,source LIMIT $1 OFFSET $2`, [pageSize + 1, (page - 1) * pageSize,q,date]);
  return { items: rows.slice(0,pageSize), hasNext: rows.length > pageSize };
}

type Impact = {
  groupNames: string[]; groupCount: number; sessionCount: number; people: number; present: number;
  records: number; presentRecords: number; recorded: number; guests: number; revisions: string;
};

async function preview(db: Db, target: Target) {
  const meeting = (await db.query<AdminMeeting>(`SELECT * FROM (${catalog}) meetings WHERE source=$1 AND id=$2`,
    [target.source,target.id])).rows[0];
  if (!meeting) throw new MeetingAdminError("Pertemuan tidak tersedia.");
  const where = target.source === "session" ? "s.id=$1 AND s.meeting_id IS NULL" : "s.meeting_id=$1";
  const counts = (await db.query<Impact>(`WITH sessions AS (
      SELECT s.id,s.group_id FROM absensi_sesi s WHERE ${where}
    ), facts AS (SELECT a.* FROM absensi a JOIN sessions s ON s.id=a.sesi_id)
    SELECT ARRAY(SELECT coalesce(nullif(trim(g.group_name),''),'Grup tanpa nama') FROM "group" g
                 WHERE g.id IN (SELECT group_id FROM sessions) ORDER BY g.group_name,g.id) AS "groupNames",
      (SELECT count(DISTINCT group_id)::int FROM sessions) AS "groupCount",
      (SELECT count(*)::int FROM sessions) AS "sessionCount",
      count(DISTINCT profile_id)::int AS people,
      count(DISTINCT profile_id) FILTER (WHERE is_masuk)::int AS present,
      count(*)::int AS records,count(*) FILTER (WHERE is_masuk)::int AS "presentRecords",
      count(is_masuk)::int AS recorded,
      (SELECT count(*)::int FROM absensi_guest g JOIN sessions s ON s.id=g.sesi_id) AS guests,
      coalesce(sum(version),0)::text AS revisions FROM facts`, [target.id])).rows[0];
  const stamp = createHash("sha256").update(JSON.stringify([target,counts])).digest("hex");
  return { meeting, counts, stamp };
}

export async function previewMeeting(actor: AdminActor, target: Target) {
  requireAdmin(actor);
  const checked = parseTarget(target.source,target.id);
  return transaction(async db => {
    await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    return preview(db,checked);
  });
}

export async function cancelMeeting(actor: AdminActor, target: Target, reason: string, confirm: boolean, stamp: string) {
  requireAdmin(actor);
  const checked = parseTarget(target.source,target.id);
  const note = typeof reason === "string" ? reason.trim() : "";
  if (!actor.profileId) throw new MeetingAdminError("Hubungkan profil Super Admin untuk mencatat pembatalan.");
  if (confirm !== true) throw new MeetingAdminError("Centang konfirmasi setelah memeriksa dampaknya.");
  if (!note || Array.from(note).length > 500 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(note))
    throw new MeetingAdminError("Isi alasan pembatalan, maksimal 500 karakter.");
  return transaction(async db => {
    // Role and actor are read again inside the same transaction as the audit.
    const account = (await db.query<{legacy:boolean}>(`SELECT roles ? 'admin' AS legacy FROM auth_account
      WHERE id=$1 AND profile_id=$2 AND active AND NOT must_change_password FOR SHARE`,[actor.id,actor.profileId])).rows[0];
    if (!account || (!account.legacy && !(await db.query(`SELECT 1 FROM profile_role
      WHERE profile_id=$1 AND role_code='superadmin' FOR SHARE`,[actor.profileId])).rowCount))
      throw new MeetingAdminError("Kewenangan Super Admin sudah berubah. Masuk kembali.");
    // QR/BOR writers lock the parent, then the group sessions. A standalone session has no parent.
    const lock = checked.source === "meeting"
      ? "SELECT cancelled_at FROM sk_meeting WHERE id=$1 FOR UPDATE"
      : "SELECT cancelled_at FROM absensi_sesi WHERE id=$1 AND meeting_id IS NULL FOR UPDATE";
    const locked = (await db.query<{cancelled_at: Date | null}>(lock, [checked.id])).rows[0];
    if (!locked) throw new MeetingAdminError("Pertemuan tidak tersedia.");
    if (locked.cancelled_at) throw new MeetingAdminError("Pertemuan sudah dibatalkan.");
    if (checked.source === "meeting")
      await db.query("SELECT id FROM absensi_sesi WHERE meeting_id=$1 ORDER BY id FOR UPDATE", [checked.id]);
    const current = await preview(db,checked);
    if (stamp !== current.stamp) throw new MeetingAdminError("Data pertemuan berubah. Muat ulang pratinjau dan periksa dampaknya.");
    const values = [checked.id,actor.profileId,note];
    if (checked.source === "meeting") {
      await db.query("UPDATE sk_meeting SET cancelled_at=now(),cancelled_by=$2,cancel_reason=$3 WHERE id=$1",values);
      await db.query("UPDATE absensi_sesi SET cancelled_at=now(),cancelled_by=$2,cancel_reason=$3 WHERE meeting_id=$1",values);
    } else {
      await db.query("UPDATE absensi_sesi SET cancelled_at=now(),cancelled_by=$2,cancel_reason=$3 WHERE id=$1",values);
    }
    await db.query(`INSERT INTO audit_log(actor_id,modul,action,entity,entity_id,detail)
      VALUES($1,'absensi_sk','batalkan_pertemuan',$2,$3,$4::jsonb)`,
      [actor.profileId, checked.source === "meeting" ? "sk_meeting" : "absensi_sesi", checked.id,
        JSON.stringify({reason:note,kind:current.meeting.kind,impact:current.counts})]);
  });
}
