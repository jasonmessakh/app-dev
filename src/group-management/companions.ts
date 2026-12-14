import { createHash } from "node:crypto";
import { pool, transaction, type Db } from "../hr/db";
import { familyRosterCtes } from "./family-roster";

type Actor = { id: string; roles: readonly string[] };
type Candidate = {
  childId: string; childName: string; familyId: string | null; activated: boolean;
  parentId: string | null; parentName: string | null; familyRole: string | null;
  assignmentId: string | null; status: string | null; companion: boolean; automatic: boolean;
  member: boolean; officer: boolean;
};
type GroupPolicy = { id: string; name: string; typeId: string; version: number };
export class ReconciliationError extends Error {}
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function checkAdmin(actor: Actor) {
  if (!actor.roles.includes("admin")) throw new ReconciliationError("Hanya Super Admin dapat merekonsiliasi pendamping.");
}
function checkGroupId(groupId: string) {
  if (!uuid.test(groupId)) throw new ReconciliationError("Grup tidak valid.");
}

// The caller owns the group row lock and the transaction for the membership or policy change.
export async function cleanupAutoCompanions(db: Db, groupId: string) {
  await db.query(`WITH ${familyRosterCtes}
    UPDATE profile_group pg SET is_pendamping=false,auto_companion=false
    WHERE pg.group_id=$1 AND pg.auto_companion AND NOT EXISTS (
      SELECT 1 FROM group_attendance_policy pol
      JOIN profile_group cg ON cg.group_id=pol.group_id AND cg.status='Aktif' AND cg.is_anggota
      JOIN family_children c ON c.child_id=cg.profile_id
      JOIN family_parents p ON p.family_id=c.family_id
      WHERE pol.track_companions AND pol.group_id=pg.group_id AND p.parent_id=pg.profile_id
    )`, [groupId]);
}

export async function listReconciliationGroups(actor: Actor) {
  checkAdmin(actor);
  return (await pool.query<{id:string; name:string}>(`SELECT g.id,coalesce(nullif(trim(g.group_name),''),'Grup tanpa nama') AS name
    FROM "group" g JOIN group_attendance_policy pol ON pol.group_id=g.id
    WHERE g.is_active AND pol.track_companions ORDER BY name,g.id`)).rows;
}

function disposition(row: Candidate) {
  if (!row.familyId) return "Periksa relasi anak dan orang tua";
  if (!row.activated) return "Periksa aktivasi keluarga";
  if (row.status && row.status !== "Aktif") return "Periksa status " + row.status;
  if (row.companion) return row.automatic ? "Sudah otomatis" : "Sudah ditugaskan manual";
  return "Tambahkan pendamping";
}

async function readPreview(db: Db, groupId: string) {
  const group = (await db.query<GroupPolicy>(`SELECT g.id,coalesce(nullif(trim(g.group_name),''),'Grup tanpa nama') AS name,
      pol.type_id AS "typeId",pol.version FROM "group" g JOIN group_attendance_policy pol ON pol.group_id=g.id
    WHERE g.id=$1 AND g.is_active AND pol.track_companions`, [groupId])).rows[0];
  if (!group) throw new ReconciliationError("Grup sudah tidak tersedia untuk rekonsiliasi.");
  const candidates = (await db.query<Candidate>(`WITH ${familyRosterCtes}
    SELECT child.id AS "childId",coalesce(nullif(trim(child.full_name),''),'Anak tanpa nama') AS "childName",c.family_id AS "familyId",
      EXISTS(SELECT 1 FROM daftar_ulang du WHERE du.status='aktif' AND du.family_id=c.family_id) AS activated,
      parent.id AS "parentId",parent.full_name AS "parentName",p.parent_role AS "familyRole",
      pg.id AS "assignmentId",pg.status,pg.is_pendamping IS TRUE AS companion,pg.auto_companion IS TRUE AS automatic,
      pg.is_anggota IS TRUE AS member,pg.is_pengurus IS TRUE AS officer
    FROM profile_group cg JOIN profile child ON child.id=cg.profile_id
    LEFT JOIN family_children c ON c.child_id=child.id
    LEFT JOIN family_parents p ON p.family_id=c.family_id
    LEFT JOIN profile parent ON parent.id=p.parent_id
    LEFT JOIN profile_group pg ON pg.group_id=cg.group_id AND pg.profile_id=p.parent_id
    WHERE cg.group_id=$1 AND cg.is_anggota AND cg.status='Aktif' AND (child.is_role_child IS TRUE OR EXISTS (
      SELECT 1 FROM profile_role pr WHERE pr.profile_id=child.id AND pr.role_code='anak'
    ) OR EXISTS (
      SELECT 1 FROM family_links l WHERE l.profile_id=child.id AND l.family_role='anak'
    ))
    ORDER BY child.id,p.parent_role,p.parent_id`, [groupId])).rows;
  const rows = candidates.map(row => ({ ...row, decision: disposition(row) }));
  const pending = [...new Set(rows.filter(row => row.decision === "Tambahkan pendamping" && row.parentId).map(row => row.parentId!))].sort();
  const fingerprint = createHash("sha256").update(JSON.stringify([group, candidates])).digest("hex");
  return {group, rows, pending, fingerprint};
}

export function previewCompanions(actor: Actor, groupId: string) {
  checkAdmin(actor);
  checkGroupId(groupId);
  return transaction(async db => {
    await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY");
    return readPreview(db, groupId);
  });
}

export function applyCompanions(actor: Actor, groupId: string, fingerprint: string) {
  checkAdmin(actor);
  checkGroupId(groupId);
  if (!/^[a-f0-9]{64}$/.test(fingerprint)) throw new ReconciliationError("Tinjau pratinjau terbaru.");
  return transaction(async db => {
    // Same lock order as activation: activations, group, then family links and assignments.
    await db.query("SELECT pg_advisory_xact_lock(704327)");
    await db.query('SELECT id FROM "group" WHERE id=$1 FOR NO KEY UPDATE', [groupId]);
    await db.query("LOCK TABLE profile_family IN SHARE MODE");
    const preview = await readPreview(db, groupId);
    if (preview.fingerprint !== fingerprint) throw new ReconciliationError("Data berubah. Periksa pratinjau terbaru sebelum menerapkan.");
    if (!preview.pending.length) return 0;
    const changed = await db.query<{profile_id:string}>(`INSERT INTO profile_group(profile_id,group_id,is_pendamping,auto_companion,status)
      SELECT p.id,$1,true,true,'Aktif' FROM unnest($2::uuid[]) p(id) ORDER BY p.id
      ON CONFLICT(profile_id,group_id) DO UPDATE SET is_pendamping=true,auto_companion=true
        WHERE profile_group.status='Aktif' AND profile_group.is_pendamping IS NOT TRUE
      RETURNING profile_id`, [groupId, preview.pending]);
    if (changed.rowCount !== preview.pending.length) throw new ReconciliationError("Relasi berubah. Periksa pratinjau terbaru.");
    const changes = new Map(preview.rows.filter(row => row.parentId).map(row => [row.parentId, row]));
    for (const id of preview.pending) {
      const old = changes.get(id)!;
      const before = old.assignmentId ? {member: old.member, officer: old.officer, companion: old.companion, status: old.status} : null;
      await db.query(`INSERT INTO group_history(actor_id,group_id,type_id,profile_id,action,before_state,after_state)
        VALUES($1,$2,$3,$4,'reconcileCompanion',$5,$6)`,
        [actor.id, groupId, preview.group.typeId, id, before, {member: old.member, officer: old.officer, companion: true, automatic: true, status: "Aktif"}]);
    }
    return preview.pending.length;
  });
}
