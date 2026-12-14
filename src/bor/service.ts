import type { CurrentUser } from "../lib/auth";
import { pool, transaction, type Db } from "../hr/db";
import { AttendanceError, createMeetingGroupSession, saveSessionChanges, wibDate } from "../lib/member-attendance";
import { borChildOrTeacher } from "./eligibility";

export class BorError extends Error {}
type Actor = Pick<CurrentUser, "id" | "profileId" | "roles" | "mustChangePassword">;
type ClassInfo = { id:string; name:string; active:boolean };
export type BorEntry = { id:string; sessionId:string; group:string; relationId:string; profileId:string;
  name:string; kind:string; version:number; present:boolean|null; note:string|null; reasonId:string|null; reasonLabel:string|null };
export type BorMark = { entryId:string; version:number; present:boolean; note?:string|null; reasonId?:string|null };
export type BorMeeting = { id:string; title:string; date:string; counted:boolean; cancelled:boolean };
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function id(value: string) {
  if (typeof value !== "string" || !uuid.test(value)) throw new BorError("Identitas tidak valid.");
  return value.toLowerCase();
}
function title(value: string) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 200) throw new BorError("Isi nama antara 1 dan 200 karakter.");
  return value.trim();
}
function isAdmin(actor: Actor) {
  return !actor.mustChangePassword && actor.roles.includes("admin");
}
function requireAdmin(actor: Actor) {
  if (!isAdmin(actor)) throw new BorError("Pengelolaan kelas BOR memerlukan Super Admin.");
}
function profile(actor: Actor) {
  if (actor.mustChangePassword || !actor.profileId) throw new BorError("Tautkan profil akun melalui Admin › Akun sebelum mencatat.");
  return id(actor.profileId);
}
const nameSql = "coalesce(nullif(trim(p.full_name),''),nullif(trim(concat_ws(' ',p.first_name,p.last_name)),''),'Profil tanpa nama')";
const groupName = "coalesce(nullif(trim(g.group_name),''),'Grup tanpa nama')";
const classCols = 'c.id,c.nama AS name,c.is_active AS active';
const activeRelation = "pg.status='Aktif' AND g.is_active AND (pg.is_anggota OR pg.is_pengurus)";
const creditEligible = `${activeRelation} AND (NOT EXISTS (SELECT 1 FROM group_attendance_policy policy
  WHERE policy.group_id=g.id AND policy.child_class) OR ${borChildOrTeacher})`;
const officerSources = `FROM bor_class_member cm JOIN profile_group pg ON pg.id=cm.profile_group_id
  JOIN "group" g ON g.id=pg.group_id JOIN profile_group officer ON officer.group_id=g.id
  WHERE cm.class_id=$2 AND ${activeRelation} AND officer.profile_id=$1 AND officer.status='Aktif' AND officer.is_pengurus`;
const officerScope = `EXISTS (SELECT 1 FROM bor_class_officer o WHERE o.class_id=c.id AND o.profile_id=$1)
  AND EXISTS (SELECT 1 ${officerSources.replace("cm.class_id=$2","cm.class_id=c.id")})`;

export async function hasBorAssignment(profileId: string) {
  return Boolean((await pool.query(`SELECT c.id FROM bor_class c WHERE c.is_active AND ${officerScope} LIMIT 1`, [id(profileId)])).rowCount);
}

export async function listBorClasses(actor: Actor, management = false) {
  if (management) requireAdmin(actor);
  if (actor.mustChangePassword) throw new BorError("Ganti sandi sebelum melanjutkan.");
  if (isAdmin(actor)) return (await pool.query<ClassInfo>(`SELECT ${classCols} FROM bor_class c
    ${management ? "" : "WHERE c.is_active"} ORDER BY c.nama,c.id`)).rows;
  if (!actor.profileId) return [];
  return (await pool.query<ClassInfo>(`SELECT ${classCols} FROM bor_class c WHERE c.is_active AND ${officerScope} ORDER BY c.nama,c.id`,
    [id(actor.profileId)])).rows;
}

async function scopedClass(db: Db, actor: Actor, classId: string, write=false, management=false) {
  const admin = isAdmin(actor);
  if (management) requireAdmin(actor);
  if (!admin) profile(actor);
  // Every roster/assignment writer locks the class first, including changes that revoke officer access.
  const {rows} = await db.query<ClassInfo>(`SELECT ${classCols} FROM bor_class c WHERE c.id=$2
    AND ($3 OR c.is_active) AND ($4 OR (${officerScope})) FOR ${write ? "UPDATE" : "SHARE"} OF c`,
    [actor.profileId,id(classId),management,admin]);
  if (!rows.length) throw new BorError("Kelas BOR tidak tersedia untuk akun ini.");
  if (write && !management) {
    // A combined meeting may touch several groups. Acquire their locks in the same order across classes.
    await db.query(`SELECT g.id FROM "group" g WHERE EXISTS (SELECT 1 FROM bor_class_member cm
      JOIN profile_group pg ON pg.id=cm.profile_group_id WHERE cm.class_id=$1 AND pg.group_id=g.id)
      ORDER BY g.id FOR NO KEY UPDATE`, [classId]);
  }
  // A concurrent revocation may have committed while PostgreSQL waited for the class lock.
  if (!admin) {
    const assigned = await db.query("SELECT 1 FROM bor_class_officer WHERE class_id=$1 AND profile_id=$2 FOR SHARE", [classId,actor.profileId]);
    const valid = await db.query(`SELECT officer.id ${officerSources} ORDER BY g.id,pg.id LIMIT 1 FOR SHARE OF g,pg,officer`, [actor.profileId,classId]);
    if (!assigned.rowCount || !valid.rowCount) throw new BorError("Penugasan BOR tidak aktif.");
  }
  return rows[0];
}
async function audit(db: Db, actor: Actor, action: string, entity: string, entityId: string, detail: Record<string,unknown> = {}) {
  await db.query(`INSERT INTO audit_log(actor_id,modul,action,entity,entity_id,detail)
    VALUES($1,'bor',$2,$3,$4,$5::jsonb)`, [actor.profileId,action,entity,entityId,JSON.stringify({...detail,accountId:actor.id})]);
}

export async function createBorClass(actor: Actor, requestId: string, rawName: string) {
  requireAdmin(actor);
  const classId = id(requestId), name = title(rawName);
  return transaction(async db => {
    const created = await db.query("INSERT INTO bor_class(id,nama,is_active,created_by) VALUES($1,$2,true,$3) ON CONFLICT(id) DO NOTHING",
      [classId,name,profile(actor)]);
    if (created.rowCount) await audit(db,actor,"buat","bor_class",classId);
    else if (!(await db.query("SELECT 1 FROM bor_class WHERE id=$1 AND nama=$2 AND created_by=$3",[classId,name,actor.profileId])).rowCount)
      throw new BorError("Permintaan kelas bertabrakan. Muat ulang halaman.");
    return classId;
  });
}

export type ClassChange = {action:"rename"; name:string; previous:string} | {action:"archive"|"restore"} |
  {action:"addMember"|"removeMember"|"addOfficer"|"removeOfficer"; targetId:string};

export async function changeBorClass(actor: Actor, classId: string, change: ClassChange) {
  requireAdmin(actor);
  profile(actor);
  return transaction(async db => {
    const before = await scopedClass(db,actor,classId,true,true);
    if (change.action === "rename") {
      if (before.name !== change.previous) throw new BorError("Nama kelas sudah berubah. Muat ulang kelas.");
      await db.query("UPDATE bor_class SET nama=$2 WHERE id=$1", [classId,title(change.name)]);
    } else if (change.action === "archive" || change.action === "restore") {
      await db.query("UPDATE bor_class SET is_active=$2 WHERE id=$1", [classId,change.action === "restore"]);
    } else if ("targetId" in change) {
      const target = id(change.targetId);
      if (change.action === "addMember") {
        if (!before.active) throw new BorError("Aktifkan kelas sebelum menambah peserta.");
        const valid = await db.query(`SELECT pg.id FROM profile_group pg JOIN "group" g ON g.id=pg.group_id
          WHERE pg.id=$1 AND pg.profile_id IS NOT NULL AND ${creditEligible} FOR SHARE OF g,pg`, [target]);
        if (!valid.rowCount) throw new BorError("Relasi peserta harus aktif dan sesuai dengan jenis peserta pada grup asal.");
        await db.query("INSERT INTO bor_class_member(class_id,profile_group_id) VALUES($1,$2) ON CONFLICT DO NOTHING", [classId,target]);
      } else if (change.action === "removeMember") {
        await db.query("DELETE FROM bor_class_member WHERE class_id=$1 AND profile_group_id=$2", [classId,target]);
      } else if (change.action === "addOfficer") {
        if (!before.active) throw new BorError("Aktifkan kelas sebelum menugaskan petugas.");
        if (!(await db.query(`SELECT officer.id ${officerSources} ORDER BY g.id,pg.id LIMIT 1 FOR SHARE OF g,pg,officer`, [target,classId])).rowCount)
          throw new BorError("Petugas harus menjadi pengurus aktif pada salah satu grup asal peserta kelas.");
        await db.query("INSERT INTO bor_class_officer(class_id,profile_id) VALUES($1,$2) ON CONFLICT DO NOTHING", [classId,target]);
      } else if (change.action === "removeOfficer") {
        await db.query("DELETE FROM bor_class_officer WHERE class_id=$1 AND profile_id=$2", [classId,target]);
      } else throw new BorError("Perubahan tidak dikenal.");
      await audit(db,actor,change.action,"bor_class",classId,{target});
      return;
    } else throw new BorError("Perubahan tidak dikenal.");
    await audit(db,actor,change.action,"bor_class",classId);
  });
}

export async function borClassSettings(actor: Actor, classId:string, search:string, page:number) {
  requireAdmin(actor);
  return transaction(async db => {
    const group = await scopedClass(db,actor,classId,false,true);
    const members = (await db.query<{id:string;name:string;group:string;eligible:boolean}>(`SELECT pg.id,
      ${nameSql} AS name,${groupName} AS "group",(${creditEligible}) IS TRUE AS eligible
      FROM bor_class_member cm JOIN profile_group pg ON pg.id=cm.profile_group_id JOIN profile p ON p.id=pg.profile_id
      JOIN "group" g ON g.id=pg.group_id WHERE cm.class_id=$1 ORDER BY name,"group",pg.id`, [classId])).rows;
    const officers = (await db.query<{id:string;name:string;eligible:boolean}>(`SELECT p.id,${nameSql} AS name,
      EXISTS (SELECT 1 FROM bor_class_member source JOIN profile_group member ON member.id=source.profile_group_id
        JOIN "group" g ON g.id=member.group_id JOIN profile_group officer ON officer.group_id=g.id
        WHERE source.class_id=$1 AND g.is_active AND member.status='Aktif' AND (member.is_anggota OR member.is_pengurus)
        AND officer.profile_id=o.profile_id AND officer.is_pengurus AND officer.status='Aktif') AS eligible
      FROM bor_class_officer o
      JOIN profile p ON p.id=o.profile_id WHERE o.class_id=$1 ORDER BY name,p.id`, [classId])).rows;
    const term = search.trim().slice(0,100);
    const offset = Number.isSafeInteger(page) && page>0 && Number.isSafeInteger((page-1)*30) ? (page-1)*30 : 0;
    const candidates = (await db.query<{id:string;profileId:string;name:string;group:string;officer:boolean;canAssign:boolean}>(`SELECT pg.id,
      p.id AS "profileId",${nameSql} AS name,${groupName} AS "group",pg.is_pengurus IS TRUE AS officer,
      (pg.is_pengurus IS TRUE AND EXISTS (SELECT 1 FROM bor_class_member cm JOIN profile_group source ON source.id=cm.profile_group_id
        WHERE cm.class_id=$3 AND source.group_id=g.id AND source.status='Aktif' AND (source.is_anggota OR source.is_pengurus))) AS "canAssign"
      FROM profile_group pg JOIN "group" g ON g.id=pg.group_id JOIN profile p ON p.id=pg.profile_id
      WHERE ${creditEligible} AND (strpos(lower(${nameSql}),lower($1))>0 OR strpos(lower(${groupName}),lower($1))>0)
      ORDER BY name,"group",pg.id LIMIT 31 OFFSET $2`, [term,offset,classId])).rows;
    return {group,members,officers,candidates:candidates.slice(0,30),hasNext:candidates.length>30};
  });
}

const meetingCols = "m.id,m.title,m.meeting_date::text AS date,m.counted,(m.cancelled_at IS NOT NULL) AS cancelled";
export async function borClassSessions(actor: Actor, classId:string) {
  return transaction(async db => {
    const group = await scopedClass(db,actor,classId,false,isAdmin(actor));
    const meetings = (await db.query<BorMeeting>(`SELECT ${meetingCols} FROM sk_meeting m
      WHERE m.bor_class_id=$1 AND m.kind='bor' ORDER BY m.meeting_date DESC,m.id`, [classId])).rows;
    return {group,meetings};
  });
}

export type StartBor = {requestId:string;title:string;counted:boolean;expectedCount:number;date:string};
export async function startBorMeeting(actor:Actor,classId:string,input:StartBor) {
  const actorProfile = profile(actor), meetingId = id(input.requestId), name = title(input.title);
  if (typeof input.counted !== "boolean" || !Number.isSafeInteger(input.expectedCount) || input.expectedCount < 0)
    throw new BorError("Periksa jenis dan jumlah pertemuan.");
  return transaction(async db => {
    await scopedClass(db,actor,classId,true);
    const previous = (await db.query("SELECT kind,bor_class_id,title,counted,meeting_date::text AS date,created_by FROM sk_meeting WHERE id=$1", [meetingId])).rows[0];
    if (previous) {
      if (previous.kind==="bor" && previous.bor_class_id===classId && previous.created_by===actorProfile && previous.title===name &&
          previous.counted===input.counted && previous.date===input.date) return meetingId;
      throw new BorError("Permintaan pertemuan bertabrakan. Muat ulang kelas.");
    }
    if (input.date !== wibDate()) throw new BorError("Tanggal WIB berubah. Muat ulang kelas.");
    const count = (await db.query<{n:number}>("SELECT count(*)::int AS n FROM sk_meeting WHERE bor_class_id=$1 AND meeting_date=$2",
      [classId,input.date])).rows[0].n;
    if (count!==input.expectedCount) throw new BorError("Daftar pertemuan berubah. Periksa riwayat kelas sebelum melanjutkan.");
    const selected = (await db.query<{id:string;groupId:string;active:boolean}>(`SELECT pg.id,pg.group_id AS "groupId",
      (${creditEligible}) IS TRUE AS active FROM bor_class_member c JOIN profile_group pg ON pg.id=c.profile_group_id
      JOIN "group" g ON g.id=pg.group_id WHERE c.class_id=$1 ORDER BY g.id,pg.id`, [classId])).rows;
    if (!selected.length) throw new BorError("Kelas belum memiliki relasi peserta.");
    if (selected.some(row => !row.active)) throw new BorError("Ada relasi kelas yang tidak aktif atau tidak memenuhi syarat grup asal. Minta Super Admin memeriksa daftar.");
    await db.query(`INSERT INTO sk_meeting(id,kind,bor_class_id,title,meeting_date,counted,created_by)
      VALUES($1,'bor',$2,$3,$4,$5,$6)`, [meetingId,classId,name,input.date,input.counted,actorProfile]);
    const byGroup = new Map<string,string[]>();
    for (const row of selected) {
      const ids = byGroup.get(row.groupId) ?? [];
      ids.push(row.id);
      byGroup.set(row.groupId,ids);
    }
    for (const [groupId,profileGroupIds] of byGroup) {
      const sid = await createMeetingGroupSession(db,{meetingId,groupId,profileId:actorProfile,date:input.date,title:name,counted:input.counted,profileGroupIds});
      const frozen = (await db.query<{id:string}>("SELECT source_profile_group_id AS id FROM absensi WHERE sesi_id=$1", [sid])).rows;
      const ids = new Set(frozen.map(r=>r.id));
      if (ids.size!==profileGroupIds.length || profileGroupIds.some(value=>!ids.has(value)))
        throw new BorError("Pilihan kelas sudah berubah atau tidak sesuai kebijakan grup asal. Periksa peserta sebelum membuka sesi.");
    }
    await audit(db,actor,"mulai","sk_meeting",meetingId,{groups:byGroup.size,participants:selected.length});
    return meetingId;
  });
}

async function scopedMeeting(db:Db,actor:Actor,meetingId:string,write=false) {
  const ref = (await db.query<{classId:string}>("SELECT bor_class_id AS \"classId\" FROM sk_meeting WHERE id=$1 AND kind='bor'", [id(meetingId)])).rows[0];
  if (!ref) throw new BorError("Pertemuan BOR tidak tersedia.");
  const group = await scopedClass(db,actor,ref.classId,false,isAdmin(actor) && !write);
  const meeting = (await db.query<BorMeeting>(`SELECT ${meetingCols} FROM sk_meeting m WHERE m.id=$1 AND m.bor_class_id=$2
    AND m.kind='bor' FOR ${write ? "UPDATE" : "SHARE"} OF m`, [meetingId,ref.classId])).rows[0];
  if (!meeting || (write && meeting.cancelled)) throw new BorError("Pertemuan BOR dibatalkan atau tidak tersedia.");
  return {group,meeting};
}

export async function readBorMeeting(actor:Actor,meetingId:string) {
  return transaction(async db => {
    const {group,meeting} = await scopedMeeting(db,actor,meetingId);
    const entries = (await db.query<BorEntry>(`SELECT a.id,a.sesi_id AS "sessionId",a.profile_id AS "profileId",
      a.source_profile_group_id AS "relationId",a.nama_peserta AS name,a.participant_kind AS kind,${groupName} AS "group",
      a.version,a.is_masuk AS present,a.catatan AS note,a.alasan_id AS "reasonId",a.alasan_label AS "reasonLabel"
      FROM absensi_sesi s JOIN "group" g ON g.id=s.group_id JOIN absensi a ON a.sesi_id=s.id
      WHERE s.meeting_id=$1 AND a.source_profile_group_id IS NOT NULL ORDER BY name,"group",a.id`, [meetingId])).rows;
    const reasons = (await db.query<{id:string;label:string}>("SELECT id,label FROM absensi_alasan WHERE aktif ORDER BY urutan,label,id")).rows;
    return {group,meeting,entries,reasons};
  });
}

export async function saveBorMarks(actor:Actor,meetingId:string,marks:BorMark[]) {
  const actorProfile = profile(actor);
  if (!Array.isArray(marks)) throw new BorError("Perubahan peserta tidak valid.");
  return transaction(async db => {
    await scopedMeeting(db,actor,meetingId,true);
    const requested = marks.map(mark => id(mark?.entryId));
    if (new Set(requested).size!==requested.length) throw new BorError("Ada baris peserta ganda.");
    const {rows} = await db.query<{id:string;sessionId:string;profileId:string}>(`SELECT a.id,s.id AS "sessionId",a.profile_id AS "profileId"
      FROM absensi_sesi s JOIN absensi a ON a.sesi_id=s.id WHERE s.meeting_id=$1 AND s.cancelled_at IS NULL
      AND a.source_profile_group_id IS NOT NULL AND a.id=ANY($2::uuid[]) ORDER BY s.id,a.profile_id FOR UPDATE OF s`, [meetingId,requested]);
    if (rows.length!==requested.length) throw new BorError("Peserta berada di luar pertemuan BOR atau sesi sudah dibatalkan.");
    const byId = new Map(requested.map((key,i)=>[key,marks[i]]));
    const batches = new Map<string,Parameters<typeof saveSessionChanges>[3]>();
    for (const row of rows) {
      const mark = byId.get(row.id)!;
      const batch = batches.get(row.sessionId) ?? [];
      batch.push({profileId:row.profileId,version:mark.version,present:mark.present,note:mark.note,reasonId:mark.reasonId});
      batches.set(row.sessionId,batch);
    }
    for (const [sessionId,changes] of batches) await saveSessionChanges(db,actorProfile,sessionId,changes);
  });
}

export function borMessage(error: unknown) {
  if (error instanceof BorError || error instanceof AttendanceError) return error.message;
  throw error;
}
