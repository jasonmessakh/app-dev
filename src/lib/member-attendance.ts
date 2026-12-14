import { pool, transaction, type Db } from "../hr/db";
import { familyRosterCtes } from "../group-management/family-roster";
import { borChildOrTeacher } from "../bor/eligibility";

export class AttendanceError extends Error {}
export class EmptyAttendanceRosterError extends AttendanceError {}
export type ParticipantKind = "child" | "member" | "companion" | "teacher" | "officer";
export type AttendancePolicy = {
  typeId: string | null; version: number; childClass: boolean; trackCompanions: boolean;
  includeOfficers: boolean; splitOfficers: boolean;
};
export type FamilyLink = { childProfileId: string; companionProfileId: string; role: "Ayah" | "Ibu" };
export type Guest = { childProfileId: string; name: string };
export type GuestChange = {
  childProfileId: string; childVersion: number; name: string | null; confirmCorrection?: boolean;
};
export type Session = {
  id: string; groupId: string; date: string; sequence: number; name: string | null;
  counted: boolean; startedAt: Date; total: number; present: number; absent: number; pending: number;
  policy: AttendancePolicy | null; guestCount: number; cancelledAt: Date | null; meetingKind: "qr" | "bor" | null;
};
export type AttendanceEntry = {
  profileId: string; name: string; present: boolean | null; note: string | null;
  reasonId: string | null; reasonLabel: string | null; version: number;
  kind: ParticipantKind | null; familyId: string | null;
};
export type AttendanceChange = {
  profileId: string; version: number; present: boolean; note?: string | null; reasonId?: string | null;
};

export function wibDate(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function ensureId(value: string) {
  if (typeof value !== "string" || !uuid.test(value)) throw new AttendanceError("Identitas tidak valid.");
}
const scope = `FROM profile_group pg JOIN "group" g ON g.id=pg.group_id
  WHERE pg.profile_id=$1 AND pg.is_pengurus AND pg.status='Aktif' AND g.is_active`;

export async function listManagedGroups(profileId: string) {
  ensureId(profileId);
  return (await pool.query<{id:string;name:string}>(`SELECT g.id, coalesce(nullif(trim(g.group_name),''),'Grup tanpa nama') AS name
    ${scope} ORDER BY name, g.id`, [profileId])).rows;
}

async function requireGroup(db: Db, profileId: string, groupId: string, creating = false) {
  ensureId(profileId);
  ensureId(groupId);
  // Group management takes the group lock before touching assignments. Use the same order.
  const lock = creating ? "FOR NO KEY UPDATE OF g" : "FOR SHARE OF g";
  const group = await db.query(`SELECT g.id ${scope} AND g.id=$2 ${lock}`, [profileId,groupId]);
  if (group.rowCount) {
    const assignment = await db.query(`SELECT id FROM profile_group WHERE group_id=$1 AND profile_id=$2
      AND status='Aktif' AND is_pengurus FOR SHARE`, [groupId,profileId]);
    if (assignment.rowCount) return;
  }
  throw new AttendanceError("Anda tidak memiliki akses pengurus aktif pada grup ini.");
}

const summaries = `SELECT s.id, s.group_id AS "groupId", s.tanggal_wib::text AS date,
    s.sesi_ke_hari_ini AS sequence, s.nama AS name, s.dihitung AS counted, s.created_at AS "startedAt",
    s.policy_snapshot AS policy, s.cancelled_at AS "cancelledAt",
    (SELECT m.kind FROM sk_meeting m WHERE m.id=s.meeting_id) AS "meetingKind",
    (SELECT count(*)::int FROM absensi_guest guest WHERE guest.sesi_id=s.id) AS "guestCount",
    count(a.id)::int AS total, count(a.id) FILTER(WHERE a.is_masuk)::int AS present,
    count(a.id) FILTER(WHERE a.is_masuk IS FALSE)::int AS absent,
    count(a.id) FILTER(WHERE a.is_masuk IS NULL)::int AS pending
  FROM absensi_sesi s LEFT JOIN absensi a ON a.sesi_id=s.id`;

export async function listSessions(profileId: string, groupId: string) {
  return transaction(async db => {
    await requireGroup(db, profileId, groupId);
    return (await db.query<Session>(`${summaries} WHERE s.group_id=$1 GROUP BY s.id
      ORDER BY s.tanggal_wib DESC, s.sesi_ke_hari_ini DESC`, [groupId])).rows;
  });
}

async function requireSession(db: Db, profileId: string, sessionId: string, writing = false) {
  ensureId(sessionId);
  const session = (await db.query<{group_id:string; meeting_id:string|null}>(
    "SELECT group_id,meeting_id FROM absensi_sesi WHERE id=$1", [sessionId])).rows[0];
  if (!session) throw new AttendanceError("Sesi tidak tersedia.");
  if (writing && session.meeting_id) {
    const parent = (await db.query<{kind:string; cancelled_at:Date|null}>(
      "SELECT kind,cancelled_at FROM sk_meeting WHERE id=$1 FOR SHARE", [session.meeting_id])).rows[0];
    await requireGroup(db, profileId, session.group_id);
    if (!parent || parent.cancelled_at) throw new AttendanceError("Pertemuan ini sudah dibatalkan.");
    if (parent.kind === "bor") throw new AttendanceError("Kehadiran kelas BOR dicatat melalui layanan BOR.");
  } else {
    await requireGroup(db, profileId, session.group_id);
  }
  if (writing) {
    const open = await db.query("SELECT id FROM absensi_sesi WHERE id=$1 AND cancelled_at IS NULL FOR UPDATE", [sessionId]);
    if (!open.rowCount) throw new AttendanceError("Pertemuan ini sudah dibatalkan.");
  }
}

export async function readSession(profileId: string, sessionId: string) {
  return transaction(async db => {
    // Summary and roster must reflect the same saved edits.
    await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
    await requireSession(db, profileId, sessionId);
    const session = (await db.query<Session>(`${summaries} WHERE s.id=$1 GROUP BY s.id`, [sessionId])).rows[0];
    const entries = (await db.query<AttendanceEntry>(`SELECT profile_id AS "profileId",nama_peserta AS name,
      is_masuk AS present,catatan AS note,alasan_id AS "reasonId",alasan_label AS "reasonLabel",version,
      participant_kind AS kind,family_id AS "familyId"
      FROM absensi WHERE sesi_id=$1 ORDER BY nama_peserta,profile_id`, [sessionId])).rows;
    const reasons = (await db.query<{id:string;label:string}>("SELECT id,label FROM absensi_alasan WHERE aktif ORDER BY urutan,label,id")).rows;
    const links = (await db.query<FamilyLink>(`SELECT child_profile_id AS "childProfileId",
      companion_profile_id AS "companionProfileId",family_role AS role FROM absensi_family_link
      WHERE sesi_id=$1 ORDER BY child_profile_id,family_role`, [sessionId])).rows;
    const guests = (await db.query<Guest>(`SELECT child_profile_id AS "childProfileId",nama AS name
      FROM absensi_guest WHERE sesi_id=$1 ORDER BY child_profile_id`, [sessionId])).rows;
    return {session,entries,reasons,links,guests};
  });
}

export type SessionInput = {expectedDate:string;expectedCount:number;counted:boolean;name:string};

const displayName = "coalesce(nullif(trim(p.full_name),''),nullif(trim(concat_ws(' ',p.first_name,p.last_name)),''),'Anggota tanpa nama')";

async function freezeChildRoster(db: Db, sessionId: string, groupId: string, policy: AttendancePolicy) {
  // Snapshot the roster and child–parent links from the same view of the family and group tables.
  const result = await db.query<{children: number}>(`WITH ${familyRosterCtes},
    assignments AS (
      SELECT p.id, ${displayName} AS name, pg.is_anggota, pg.is_pengurus, pg.is_pendamping,
        (p.is_role_child IS TRUE OR EXISTS(SELECT 1 FROM profile_role r WHERE r.profile_id=p.id AND r.role_code='anak')
          OR EXISTS(SELECT 1 FROM family_links l WHERE l.profile_id=p.id AND l.family_role='anak')) AS child
      FROM profile_group pg JOIN profile p ON p.id=pg.profile_id
      WHERE pg.group_id=$2 AND pg.status='Aktif'
    ), children AS (
      SELECT a.id, fc.family_id FROM assignments a LEFT JOIN family_children fc ON fc.child_id=a.id
      WHERE a.is_anggota AND a.child AND NOT ($3 AND a.is_pengurus IS TRUE)
    ), parent_links AS (
      SELECT c.id AS child_id, c.family_id, fp.parent_id,
        CASE fp.parent_role WHEN 'ayah' THEN 'Ayah' ELSE 'Ibu' END AS role
      FROM children c JOIN family_parents fp ON fp.family_id=c.family_id
      JOIN assignments p ON p.id=fp.parent_id AND p.is_pendamping
      WHERE $4
    ), classified AS (
      SELECT a.id,a.name,CASE
        WHEN c.id IS NOT NULL THEN 'child'
        WHEN $3 AND a.is_pengurus THEN 'teacher'
        WHEN EXISTS(SELECT 1 FROM parent_links l WHERE l.parent_id=a.id) THEN 'companion'
        END AS kind, CASE WHEN $4 THEN c.family_id END AS family_id
      FROM assignments a LEFT JOIN children c ON c.id=a.id
    ), inserted AS (
      INSERT INTO absensi(sesi_id,profile_id,nama_peserta,participant_kind,family_id)
      SELECT $1,id,name,kind,family_id FROM classified WHERE kind IS NOT NULL
      RETURNING profile_id,participant_kind
    ), links AS (
      INSERT INTO absensi_family_link(sesi_id,child_profile_id,companion_profile_id,family_id,family_role)
      SELECT $1,l.child_id,l.parent_id,l.family_id,l.role FROM parent_links l
      JOIN inserted c ON c.profile_id=l.child_id JOIN inserted p ON p.profile_id=l.parent_id
    ) SELECT count(*)::int AS children FROM inserted WHERE participant_kind='child'`,
    [sessionId,groupId,policy.includeOfficers,policy.trackCompanions]);
  if (!result.rows[0].children) throw new EmptyAttendanceRosterError("Grup ini belum memiliki anak anggota aktif untuk diabsen.");
}

async function freezeAdultRoster(db: Db, sessionId: string, groupId: string, policy: AttendancePolicy) {
  const result = await db.query(`INSERT INTO absensi(sesi_id,profile_id,nama_peserta,participant_kind)
    SELECT $1,p.id,${displayName},
      CASE WHEN $3 AND $4 AND pg.is_pengurus THEN 'officer' ELSE 'member' END
    FROM profile_group pg JOIN profile p ON p.id=pg.profile_id
    WHERE pg.group_id=$2 AND pg.status='Aktif' AND (pg.is_anggota OR ($3 AND pg.is_pengurus))`,
    [sessionId,groupId,policy.includeOfficers,policy.splitOfficers]);
  if (!result.rowCount) throw new EmptyAttendanceRosterError("Grup ini belum memiliki peserta aktif untuk diabsen.");
}

export async function startSession(profileId: string, groupId: string, input: SessionInput) {
  if (!input || typeof input.counted !== "boolean" || typeof input.name !== "string" ||
      !Number.isSafeInteger(input.expectedCount) || input.expectedCount < 0)
    throw new AttendanceError("Periksa jenis dan urutan sesi.");
  const name = input.name.trim();
  if (!input.counted && !name) throw new AttendanceError("Isi nama pertemuan untuk sesi yang tidak dihitung.");
  if (name.length > 200) throw new AttendanceError("Nama pertemuan maksimal 200 karakter.");
  return transaction(async db => {
    await requireGroup(db, profileId, groupId, true);
    const date = wibDate();
    if (input.expectedDate !== date) throw new AttendanceError("Tanggal WIB sudah berubah. Muat ulang daftar sesi.");
    const {count} = (await db.query<{count:number}>(`SELECT count(*)::int AS count FROM absensi_sesi
      WHERE group_id=$1 AND tanggal_wib=$2`, [groupId,date])).rows[0];
    if (count !== input.expectedCount) throw new AttendanceError("Daftar sesi berubah. Muat ulang dan periksa pertemuan yang sudah dibuat.");
    return insertSession(db, {groupId, profileId, date, title:name, counted:input.counted}, count + 1);
  });
}

type GroupSessionInput = {
  groupId: string; profileId: string; date: string; title: string; counted: boolean;
  meetingId?: string; profileGroupIds?: string[];
};

async function freezeBorRoster(db: Db, id: string, groupId: string, ids: string[], policy: AttendancePolicy) {
  if (!ids.length || new Set(ids).size !== ids.length) throw new AttendanceError("Periksa pilihan peserta BOR.");
  const result = await db.query(`INSERT INTO absensi
    (sesi_id,profile_id,nama_peserta,participant_kind,source_profile_group_id)
    SELECT $1,p.id,${displayName},
      CASE WHEN pg.is_pengurus AND $4 THEN 'teacher' WHEN $4 THEN 'child'
        WHEN pg.is_pengurus AND $5 THEN 'officer' ELSE 'member' END,pg.id
    FROM profile_group pg JOIN profile p ON p.id=pg.profile_id
    WHERE pg.group_id=$2 AND pg.id=ANY($3::uuid[]) AND pg.status='Aktif'
      AND (pg.is_anggota OR pg.is_pengurus)
      AND (NOT $4 OR ${borChildOrTeacher})`, [id,groupId,ids,policy.childClass,policy.splitOfficers]);
  if (result.rowCount !== ids.length) throw new AttendanceError("Periksa daftar kelas BOR. Peserta harus aktif di grup asal dan anggota kelas anak harus berperan sebagai anak atau guru.");
}

async function insertSession(db: Db, input: GroupSessionInput, sequence: number) {
  const policy = (await db.query<AttendancePolicy>(`SELECT type_id AS "typeId",version,child_class AS "childClass",
    track_companions AS "trackCompanions",include_officers AS "includeOfficers",split_officers AS "splitOfficers"
    FROM group_attendance_policy WHERE group_id=$1`, [input.groupId])).rows[0];
  if (!policy) throw new AttendanceError("Kebijakan absensi grup tidak tersedia.");
  // A BOR roster explicitly contains members/officers and has no companion check-in.
  const snapshot = input.profileGroupIds ? {...policy,includeOfficers:true,trackCompanions:false} : policy;
  const {rows:[{id}]} = await db.query<{id:string}>(`INSERT INTO absensi_sesi
    (group_id,tanggal_wib,sesi_ke_hari_ini,dihitung,nama,dibuat_oleh_profile_id,policy_snapshot,meeting_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [input.groupId,input.date,sequence,input.counted,input.title || null,input.profileId,JSON.stringify(snapshot),input.meetingId ?? null]);
  if (input.profileGroupIds) {
    await freezeBorRoster(db,id,input.groupId,input.profileGroupIds,snapshot);
  } else {
    if (policy.childClass) await freezeChildRoster(db,id,input.groupId,policy);
    else await freezeAdultRoster(db,id,input.groupId,policy);
    if (input.meetingId) await db.query(`UPDATE absensi a SET source_profile_group_id=pg.id FROM profile_group pg
      WHERE a.sesi_id=$1 AND pg.group_id=$2 AND pg.profile_id=a.profile_id AND pg.status='Aktif'`, [id,input.groupId]);
  }
  return id;
}

// Called by the authorized BOR or QR service, in its parent meeting transaction.
export async function createMeetingGroupSession(db: Db, input: GroupSessionInput & {meetingId:string}) {
  const group = await db.query('SELECT id FROM "group" WHERE id=$1 AND is_active FOR NO KEY UPDATE', [input.groupId]);
  if (!group.rowCount) throw new AttendanceError("Grup pertemuan sudah tidak aktif.");
  const {rows:[{sequence}]} = await db.query<{sequence:number}>(`SELECT coalesce(max(sesi_ke_hari_ini),0)+1 AS sequence
    FROM absensi_sesi WHERE group_id=$1 AND tanggal_wib=$2`, [input.groupId,input.date]);
  return insertSession(db,input,sequence);
}

function validateGuestChanges(guests: GuestChange[]) {
  if (!Array.isArray(guests)) throw new AttendanceError("Perubahan pendamping lain tidak valid.");
  const children = new Set<string>();
  for (const guest of guests) {
    if (!guest || typeof guest !== "object") throw new AttendanceError("Pendamping lain tidak valid.");
    ensureId(guest.childProfileId);
    const id = guest.childProfileId.toLowerCase();
    if (children.has(id) || !Number.isSafeInteger(guest.childVersion) || guest.childVersion < 0)
      throw new AttendanceError("Periksa anak dan versi pendamping lain.");
    if (guest.name !== null && (typeof guest.name !== "string" || !guest.name.trim() ||
        Array.from(guest.name.trim()).length > 160 || /[\u0000-\u001f\u007f]/.test(guest.name)))
      throw new AttendanceError("Isi satu nama pendamping lain, maksimal 160 karakter.");
    children.add(id);
  }
}

async function checkGuestVersions(db: Db, sessionId: string, guests: GuestChange[]) {
  for (const guest of guests) {
    const {rows} = await db.query<{version:number; nama:string|null}>(`SELECT a.version,g.nama FROM absensi a
      JOIN absensi_sesi s ON s.id=a.sesi_id
      LEFT JOIN absensi_guest g ON g.sesi_id=a.sesi_id AND g.child_profile_id=a.profile_id
      WHERE a.sesi_id=$1 AND a.profile_id=$2 AND a.participant_kind='child'
        AND a.family_id IS NOT NULL AND s.policy_snapshot->>'trackCompanions'='true' FOR UPDATE OF a`,
      [sessionId,guest.childProfileId]);
    if (!rows.length || rows[0].version !== guest.childVersion)
      throw new AttendanceError("Data pendamping berubah atau keluarga anak belum terverifikasi. Muat ulang sesi.");
    if (rows[0].nama !== null && guest.confirmCorrection !== true)
      throw new AttendanceError("Konfirmasikan koreksi pendamping lain yang sudah tersimpan.");
    if (rows[0].nama === null && guest.name === null) throw new AttendanceError("Pendamping lain tidak ditemukan.");
  }
}

async function saveGuests(db: Db, sessionId: string, actorId: string, guests: GuestChange[]) {
  for (const guest of guests) {
    // The child's durable version also advances on removal; stale devices cannot recreate a deleted guest.
    const child = (await db.query<{id:string;version:number}>(`UPDATE absensi SET version=version+1
      WHERE sesi_id=$1 AND profile_id=$2 RETURNING id,version`,
      [sessionId,guest.childProfileId])).rows[0];
    if (guest.name === null) {
      await db.query("DELETE FROM absensi_guest WHERE sesi_id=$1 AND child_profile_id=$2", [sessionId,guest.childProfileId]);
    } else {
      await db.query(`INSERT INTO absensi_guest(sesi_id,child_profile_id,nama,version) VALUES ($1,$2,$3,$4)
        ON CONFLICT(sesi_id,child_profile_id) DO UPDATE SET nama=excluded.nama,version=excluded.version`,
        [sessionId,guest.childProfileId,guest.name.trim(),child.version]);
    }
    await db.query(`INSERT INTO audit_log(actor_id,modul,action,entity,entity_id,detail)
      VALUES($1,'absensi_sk',$2,'absensi_guest',$3,$4::jsonb)`, [actorId,guest.name === null ? "hapus" : "simpan",
      child.id,JSON.stringify({version:child.version})]);
  }
  const invalid = await db.query<{name:string}>(`SELECT a.nama_peserta AS name FROM absensi_guest g
    JOIN absensi a ON a.sesi_id=g.sesi_id AND a.profile_id=g.child_profile_id
    WHERE g.sesi_id=$1 AND (a.is_masuk IS NOT TRUE OR EXISTS (
      SELECT 1 FROM absensi_family_link l JOIN absensi p ON p.sesi_id=l.sesi_id AND p.profile_id=l.companion_profile_id
      WHERE l.sesi_id=g.sesi_id AND l.child_profile_id=g.child_profile_id AND p.is_masuk))
    ORDER BY a.nama_peserta,a.profile_id`, [sessionId]);
  if (invalid.rowCount) throw new AttendanceError("Periksa dan konfirmasikan penghapusan pendamping lain untuk: "
    + invalid.rows.map(row => row.name).join(", ") + ". Pendamping lain hanya dicatat ketika anak hadir tanpa ayah/ibu yang hadir.");
}

export async function saveAttendance(profileId: string, sessionId: string, changes: AttendanceChange[], guests: GuestChange[] = []) {
  return transaction(async db => {
    await requireSession(db, profileId, sessionId, true);
    await saveSessionChanges(db, profileId, sessionId, changes, guests);
  });
}

// Caller must authorize the actor for the meeting and hold its session row lock.
export async function saveSessionChanges(db: Db, profileId: string, sessionId: string, changes: AttendanceChange[], guests: GuestChange[] = []) {
  if (!Array.isArray(changes)) throw new AttendanceError("Perubahan peserta tidak valid.");
  validateGuestChanges(guests);
  const seen = new Set<string>();
  for (const row of changes) {
    if (!row || typeof row !== "object") throw new AttendanceError("Peserta tidak valid.");
    ensureId(row.profileId);
    const id = row.profileId.toLowerCase();
    if (seen.has(id) || !Number.isSafeInteger(row.version) || row.version < 0 || typeof row.present !== "boolean") {
      throw new AttendanceError("Periksa pilihan dan versi kehadiran peserta.");
    }
    seen.add(id);
    if (row.note != null && (typeof row.note !== "string" || row.note.length > 500 || (!row.present && row.note.trim())))
      throw new AttendanceError("Catatan hadir maksimal 500 karakter.");
    if (row.reasonId != null) {
      ensureId(row.reasonId);
      if (row.present) throw new AttendanceError("Alasan tidak hadir hanya berlaku bagi peserta yang tidak hadir.");
    }
  }
  await checkGuestVersions(db, sessionId, guests);
  // Lock rows in stable order across devices, then verify their individual versions.
  for (const row of [...changes].sort((a,b) => a.profileId.toLowerCase().localeCompare(b.profileId.toLowerCase()))) {
    const previous = (await db.query<{
      version:number; is_masuk:boolean|null; catatan:string|null; alasan_id:string|null; alasan_label:string|null;
    }>(`SELECT version,is_masuk,catatan,alasan_id,alasan_label FROM absensi
      WHERE sesi_id=$1 AND profile_id=$2 FOR UPDATE`, [sessionId,row.profileId])).rows[0];
    if (!previous || previous.version !== row.version)
      throw new AttendanceError("Data peserta sudah berubah atau tidak ada dalam sesi. Muat ulang sebelum menyimpan kembali.");
    const reasonId = row.present ? null : row.reasonId?.toLowerCase() || null;
    let label: string | null = null;
    if (reasonId && previous.alasan_id === reasonId) {
      label = previous.alasan_label;
    } else if (reasonId) {
      const reason = (await db.query<{label:string}>("SELECT label FROM absensi_alasan WHERE id=$1 AND aktif FOR SHARE", [reasonId])).rows[0];
      if (!reason) throw new AttendanceError("Alasan ini sudah tidak tersedia. Pilih alasan lain.");
      label = reason.label;
    }
    const note = row.present ? row.note?.trim() || null : null;
    const updated = await db.query<{id:string}>(`UPDATE absensi SET is_masuk=$3,catatan=$4,alasan_id=$5,alasan_label=$6,
      dicatat_oleh_profile_id=$7,updated_at=clock_timestamp(),version=version+1
      WHERE sesi_id=$1 AND profile_id=$2 RETURNING id`, [sessionId,row.profileId,row.present,note,reasonId,label,profileId]);
    await db.query(`INSERT INTO audit_log(actor_id,modul,action,entity,entity_id,detail)
      VALUES($1,'absensi_sk','simpan','absensi',$2,$3::jsonb)`,
      [profileId,updated.rows[0].id,JSON.stringify({before:previous,after:{is_masuk:row.present,catatan:note,alasan_id:reasonId,alasan_label:label,version:row.version+1}})]);
  }
  await saveGuests(db, sessionId, profileId, guests);
}
