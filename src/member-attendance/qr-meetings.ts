import { createHash, randomBytes } from "node:crypto";
import type { Db } from "../hr/db";
import { transaction } from "../hr/db";
import { createMeetingGroupSession, EmptyAttendanceRosterError } from "../lib/member-attendance";

export class QrMeetingError extends Error {}
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const prefix = "eunike:qr:";
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const ktbKelompok = "1ddb619d-66dc-4cab-bd1a-5b785052af82";

export type MeetingTarget = {mode: "type"; typeId: string} | {mode: "groups"; groupIds: string[]};
export type QrMeetingInput = {
  requestId: string; title: string; date: string; opens: string; closes: string; counted: boolean;
  target: MeetingTarget;
};
type GroupChoice = {id:string; name:string};
type MeetingRow = {id:string; title:string; date:string; counted:boolean; opens:string; closes:string; cancelled:boolean};
type ScanRow = {id:string; sessionId:string; groupId:string; sourceId:string; present:boolean|null; version:number; typeId:string|null};

function checkId(value: string) {
  if (typeof value !== "string" || !uuid.test(value)) throw new QrMeetingError("Identitas tidak valid.");
}
async function requireAdmin(db: Db, accountId: string) {
  checkId(accountId);
  const actor = (await db.query<{profile_id:string|null}>(`SELECT a.profile_id FROM auth_account a WHERE a.id=$1
    AND a.active AND NOT a.must_change_password AND (a.roles ? 'admin' OR EXISTS (
      SELECT 1 FROM profile_role r WHERE r.profile_id=a.profile_id AND r.role_code='superadmin')) FOR SHARE OF a`,[accountId])).rows[0];
  if (!actor) throw new QrMeetingError("Hanya Super Admin dapat mengelola pertemuan QR.");
  return actor;
}
const meetingColumns = `m.id,m.title,m.meeting_date::text AS date,m.counted,m.cancelled_at IS NOT NULL AS cancelled,
  to_char(m.opens_at AT TIME ZONE 'Asia/Jakarta','HH24:MI') AS opens,
  to_char(m.closes_at AT TIME ZONE 'Asia/Jakarta','HH24:MI') AS closes`;
const groupName = "coalesce(nullif(trim(g.group_name),''),'Grup tanpa nama')";
const typeName = "coalesce(nullif(trim(t.group_type_name),''),'Tipe tanpa nama')";

export function qrMeetingCatalog(accountId: string) {
  return transaction(async db => {
    await requireAdmin(db,accountId);
    const types = (await db.query<GroupChoice>(`SELECT t.id,${typeName} AS name FROM group_type t
      WHERE t.is_active AND EXISTS(SELECT 1 FROM "group" g WHERE g.group_type_id=t.id AND g.is_active)
      ORDER BY name,t.id`)).rows;
    const groups = (await db.query<GroupChoice & {type:string}>(`SELECT g.id,${groupName} AS name,${typeName} AS type FROM "group" g
      LEFT JOIN group_type t ON t.id=g.group_type_id WHERE g.is_active ORDER BY type,name,g.id`)).rows;
    const meetings = (await db.query<MeetingRow>(`SELECT ${meetingColumns} FROM sk_meeting m WHERE m.kind='qr'
      ORDER BY m.meeting_date DESC,m.opens_at DESC,m.id`)).rows;
    return {types,groups,meetings};
  });
}
export function readQrMeeting(accountId: string, meetingId: string) {
  checkId(meetingId);
  return transaction(async db => {
    await requireAdmin(db,accountId);
    const item = (await db.query<MeetingRow & {token:string}>(`SELECT ${meetingColumns},m.qr_token AS token
      FROM sk_meeting m WHERE m.id=$1 AND m.kind='qr'`,[meetingId])).rows[0];
    if (!item) return null;
    const groups = (await db.query<GroupChoice & {total:number; present:number}>(`SELECT g.id,${groupName} AS name,
      count(a.id)::int AS total,count(a.id) FILTER (WHERE a.is_masuk)::int AS present FROM absensi_sesi s
      JOIN "group" g ON g.id=s.group_id LEFT JOIN absensi a ON a.sesi_id=s.id
      WHERE s.meeting_id=$1 GROUP BY g.id ORDER BY name,g.id`,[meetingId])).rows;
    const audit = await db.query<{skipped:GroupChoice[]}>(`SELECT detail->'skipped' AS skipped FROM audit_log
      WHERE entity='sk_meeting' AND entity_id=$1 AND action='create_qr' LIMIT 1`,[meetingId]);
    const {token,...meeting} = item;
    return {meeting, groups, skipped:audit.rows[0]?.skipped ?? [], payload:item.cancelled ? null : prefix + token};
  });
}
function normalize(input: QrMeetingInput) {
  checkId(input.requestId);
  if (typeof input.title !== "string" || !input.title.trim() || Array.from(input.title.trim()).length>200)
    throw new QrMeetingError("Isi nama pertemuan, maksimal 200 karakter.");
  const stamp = new Date(input.date+"T00:00:00.000Z");
  const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || input.date.startsWith("0000") || !Number.isFinite(stamp.getTime()) || stamp.toISOString().slice(0,10)!==input.date ||
    !clock.test(input.opens) || !clock.test(input.closes) || input.closes<=input.opens || typeof input.counted!=="boolean")
    throw new QrMeetingError("Periksa tanggal dan rentang waktu WIB. Penutupan harus sesudah pembukaan pada tanggal yang sama.");
  const {target} = input;
  if (!target || (target.mode!=="type" && target.mode!=="groups")) throw new QrMeetingError("Pilih cakupan pertemuan.");
  if (target.mode==="type") {
    checkId(target.typeId);
    return {...input, title:input.title.trim(), target:{mode:"type" as const, typeId:target.typeId.toLowerCase()}};
  }
  if (!Array.isArray(target.groupIds) || !target.groupIds.length) throw new QrMeetingError("Pilih minimal satu grup.");
  target.groupIds.forEach(checkId);
  return {...input, title:input.title.trim(), target:{mode:"groups" as const, groupIds:[...new Set(target.groupIds.map(id => id.toLowerCase()))].sort()}};
}
async function resolveGroups(db: Db,target: MeetingTarget) {
  if (target.mode==="type") {
    const groups = (await db.query<GroupChoice>(`SELECT g.id,${groupName} AS name FROM "group" g
      WHERE g.group_type_id=$1 AND g.is_active ORDER BY g.id FOR NO KEY UPDATE`,[target.typeId])).rows;
    const selected = await db.query("SELECT id FROM group_type WHERE id=$1 AND is_active FOR SHARE",[target.typeId]);
    if (!selected.rowCount) throw new QrMeetingError("Tipe grup tidak aktif atau tidak tersedia.");
    return groups;
  }
  const groups = (await db.query<GroupChoice>(`SELECT g.id,${groupName} AS name FROM "group" g
    WHERE g.id=ANY($1::uuid[]) AND g.is_active ORDER BY g.id FOR NO KEY UPDATE`,[target.groupIds])).rows;
  if (groups.length!==target.groupIds.length) throw new QrMeetingError("Ada grup pilihan yang tidak aktif atau tidak tersedia.");
  return groups;
}
export function createQrMeeting(accountId: string, raw: QrMeetingInput) {
  const input = normalize(raw);
  const id = input.requestId.toLowerCase();
  const fingerprint = createHash("sha256").update(JSON.stringify([input.title,input.date,input.opens,input.closes,input.counted,input.target])).digest("hex");
  return transaction(async db => {
    const actor = await requireAdmin(db,accountId);
    if (!actor.profile_id) throw new QrMeetingError("Hubungkan profil Super Admin sebelum membuat pertemuan.");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",["qr-meeting:"+id]);
    const previous = (await db.query<{actor:string; fingerprint:string|null}>(`SELECT m.created_by AS actor,
      (SELECT detail->>'fingerprint' FROM audit_log WHERE entity='sk_meeting' AND entity_id=m.id::text AND action='create_qr' LIMIT 1) AS fingerprint
      FROM sk_meeting m WHERE m.id=$1`,[id])).rows[0];
    if (previous) {
      if (previous.actor===actor.profile_id && previous.fingerprint===fingerprint) return id;
      throw new QrMeetingError("Formulir sudah digunakan. Muat ulang sebelum membuat pertemuan lain.");
    }
    const groups = await resolveGroups(db,input.target);
    if (!groups.length) throw new QrMeetingError("Cakupan ini belum memiliki grup aktif.");
    const token = randomBytes(32).toString("base64url");
    await db.query(`INSERT INTO sk_meeting(id,kind,title,meeting_date,counted,opens_at,closes_at,qr_token,created_by)
      VALUES($1,'qr',$2,$3,$4,$5::timestamptz,$6::timestamptz,$7,$8)`,
      [id,input.title,input.date,input.counted,input.date+"T"+input.opens+":00+07:00",input.date+"T"+input.closes+":00+07:00",token,actor.profile_id]);
    const skipped: GroupChoice[] = [];
    for (const group of groups) {
      await db.query("SAVEPOINT qr_group");
      try {
        await createMeetingGroupSession(db,{meetingId:id,groupId:group.id,profileId:actor.profile_id,
          date:input.date,title:input.title,counted:input.counted});
      } catch(error) {
        if (!(error instanceof EmptyAttendanceRosterError)) throw error;
        if (input.target.mode==="groups") throw new QrMeetingError("Grup pilihan belum memiliki peserta: "+group.name+".");
        await db.query("ROLLBACK TO SAVEPOINT qr_group");
        skipped.push(group);
      }
      await db.query("RELEASE SAVEPOINT qr_group");
    }
    if (skipped.length===groups.length) throw new QrMeetingError("Seluruh grup dalam cakupan ini belum memiliki peserta.");
    // One QR represents one attendance credit per person, including manual entry by an officer.
    const conflict = (await db.query<{people:number; groups:string[]}>(`WITH roster AS (
        SELECT a.profile_id,s.group_id FROM absensi_sesi s JOIN absensi a ON a.sesi_id=s.id WHERE s.meeting_id=$1
      ), duplicated AS (SELECT profile_id FROM roster GROUP BY profile_id HAVING count(*)>1)
      SELECT count(DISTINCT d.profile_id)::int AS people,
        array_agg(DISTINCT ${groupName} ORDER BY ${groupName}) AS groups
      FROM duplicated d JOIN roster r ON r.profile_id=d.profile_id JOIN "group" g ON g.id=r.group_id`,[id])).rows[0];
    if (conflict.people) throw new QrMeetingError(`${conflict.people} peserta terdaftar di beberapa grup tujuan (${conflict.groups.join(", ")}). Periksa keanggotaan atau pilih grup tertentu.`);
    await db.query(`INSERT INTO audit_log(actor_id,modul,action,entity,entity_id,detail)
      VALUES($1,'absensi_sk','create_qr','sk_meeting',$2,$3::jsonb)`,
      [actor.profile_id,id,JSON.stringify({fingerprint,target:input.target,skipped,sessions:groups.length-skipped.length})]);
    return id;
  });
}

export function checkInQr(accountId: string, payload: string) {
  checkId(accountId);
  if (typeof payload!=="string" || !payload.startsWith(prefix) || !tokenPattern.test(payload.slice(prefix.length)))
    throw new QrMeetingError("Kode QR tidak valid.");
  return transaction(async db => {
    // Only the session account is accepted at the boundary. Look up the profile inside the transaction.
    const owner = (await db.query<{profile_id:string|null}>(`SELECT profile_id FROM auth_account WHERE id=$1
      AND active AND NOT must_change_password FOR SHARE`,[accountId])).rows[0]?.profile_id;
    if (!owner) throw new QrMeetingError("Akun aktif dengan profil terhubung diperlukan.");
    const meeting = (await db.query<{id:string; available:boolean}>(`SELECT id,
      cancelled_at IS NULL AND clock_timestamp()>=opens_at AND clock_timestamp()<closes_at AS available
      FROM sk_meeting WHERE qr_token=$1 AND kind='qr' FOR SHARE`,[payload.slice(prefix.length)])).rows[0];
    if (!meeting?.available) throw new QrMeetingError("Kode tidak berlaku atau waktu absensi sudah ditutup.");
    // Group mutations lock the group before the assignment, manual attendance locks the session before entries.
    await db.query(`SELECT g.id FROM "group" g WHERE EXISTS (
      SELECT 1 FROM absensi_sesi s JOIN absensi a ON a.sesi_id=s.id
      WHERE s.group_id=g.id AND s.meeting_id=$1 AND a.profile_id=$2
    ) ORDER BY g.id FOR SHARE`,[meeting.id,owner]);
    const candidates = (await db.query<ScanRow>(`SELECT a.id,s.id AS "sessionId",g.id AS "groupId",pg.id AS "sourceId",
      a.is_masuk AS present,a.version,s.policy_snapshot->>'typeId' AS "typeId"
      FROM absensi_sesi s JOIN "group" g ON g.id=s.group_id JOIN absensi a ON a.sesi_id=s.id
      JOIN profile_group pg ON pg.id=a.source_profile_group_id AND pg.profile_id=a.profile_id AND pg.group_id=s.group_id
      WHERE s.meeting_id=$1 AND a.profile_id=$2 AND g.is_active AND pg.status='Aktif' AND s.cancelled_at IS NULL
        AND CASE a.participant_kind WHEN 'teacher' THEN pg.is_pengurus WHEN 'officer' THEN pg.is_pengurus
          WHEN 'companion' THEN pg.is_pendamping WHEN 'child' THEN pg.is_anggota
          WHEN 'member' THEN pg.is_anggota OR (coalesce((s.policy_snapshot->>'includeOfficers')::boolean,false) AND pg.is_pengurus)
          ELSE false END
      ORDER BY pg.id FOR SHARE OF pg`,[meeting.id,owner])).rows;
    if (!candidates.length) throw new QrMeetingError("Profil Anda tidak tercatat sebagai peserta aktif pertemuan ini.");
    if (candidates.length!==1) throw new QrMeetingError("Terdapat beberapa keanggotaan tujuan. Minta pengurus memeriksa grup Anda.");
    const row = candidates[0];
    if (row.typeId===ktbKelompok) {
      const memberships = await db.query(`SELECT pg.id FROM profile_group pg JOIN "group" g ON g.id=pg.group_id
        WHERE pg.profile_id=$1 AND pg.status='Aktif' AND (pg.is_anggota OR pg.is_pengurus) AND g.is_active
        AND g.group_type_id=$2 ORDER BY pg.id`,[owner,ktbKelompok]);
      if (memberships.rowCount!==1 || memberships.rows[0].id!==row.sourceId)
        throw new QrMeetingError("Keanggotaan aktif KTB Kelompok perlu diperiksa pengurus.");
    }
    const session = await db.query("SELECT id FROM absensi_sesi WHERE id=$1 AND cancelled_at IS NULL FOR UPDATE",[row.sessionId]);
    const record = (await db.query<{present:boolean|null; version:number}>(`SELECT is_masuk AS present,version FROM absensi
      WHERE id=$1 AND sesi_id=$2 AND profile_id=$3 FOR UPDATE`,[row.id,row.sessionId,owner])).rows[0];
    if (!session.rowCount || !record) throw new QrMeetingError("Sesi tidak tersedia.");
    const open = await db.query(`SELECT id FROM sk_meeting WHERE id=$1 AND cancelled_at IS NULL
      AND clock_timestamp()>=opens_at AND clock_timestamp()<closes_at`,[meeting.id]);
    if (!open.rowCount) throw new QrMeetingError("Waktu absensi sudah ditutup.");
    if (record.present===true) return {already:true,sessionId:row.sessionId};
    if (record.present===false) throw new QrMeetingError("Status tidak hadir sudah dicatat. Hubungi pengurus untuk koreksi.");
    const conflicting = await db.query(`SELECT 1 FROM absensi a JOIN absensi_sesi s ON s.id=a.sesi_id
      WHERE s.meeting_id=$1 AND s.cancelled_at IS NULL AND a.profile_id=$2 AND a.is_masuk AND a.id<>$3
      UNION ALL SELECT 1 FROM absensi_family_link l JOIN absensi_guest guest
        ON guest.sesi_id=l.sesi_id AND guest.child_profile_id=l.child_profile_id
      WHERE l.sesi_id=$4 AND l.companion_profile_id=$2 LIMIT 1`,[meeting.id,owner,row.id,row.sessionId]);
    if (conflicting.rowCount) throw new QrMeetingError("Ada catatan kehadiran terkait. Hubungi pengurus untuk memeriksanya.");
    await db.query(`UPDATE absensi SET is_masuk=true,dicatat_oleh_profile_id=$2,updated_at=clock_timestamp(),version=version+1
      WHERE id=$1`,[row.id,owner]);
    await db.query(`INSERT INTO audit_log(actor_id,modul,action,entity,entity_id,detail)
      VALUES($1,'absensi_sk','scan_qr','absensi',$2,$3::jsonb)`,[owner,row.id,JSON.stringify({meetingId:meeting.id,version:record.version+1})]);
    return {already:false,sessionId:row.sessionId};
  });
}
