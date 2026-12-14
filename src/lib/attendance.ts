import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { attendanceRecord, attendanceSession } from "@/db/schema-admin";
import { registrationSK } from "@/db/schema";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function eligible(sk: string | null) {
  const active = inArray(registrationSK.status, ["diajukan", "diterima"]);
  return sk ? and(active, eq(registrationSK.pilihSK, sk)) : active;
}

export function listAttendanceSessions() {
  return db.select().from(attendanceSession).orderBy(desc(attendanceSession.startsAt));
}

export async function attendanceRoster(sessionId: string) {
  if (!uuid.test(sessionId)) return null;
  const [session] = await db.select().from(attendanceSession).where(eq(attendanceSession.id, sessionId));
  if (!session) return null;
  const people = await db.select({
    id: registrationSK.id, suami: registrationSK.fullNameHusband, istri: registrationSK.fullNameWife,
    sk: registrationSK.pilihSK, hadir: attendanceRecord.hadir,
  }).from(registrationSK).leftJoin(attendanceRecord, and(eq(attendanceRecord.sessionId, sessionId), eq(attendanceRecord.registrationSKID, registrationSK.id)))
    .where(eligible(session.sk)).orderBy(asc(registrationSK.fullNameHusband), asc(registrationSK.id));
  return { session, people };
}

export async function saveAttendance(fd: FormData, sessionId: string, actor: string) {
  const ids = [...new Set(fd.getAll("reg").map(String))];
  if (!uuid.test(sessionId) || !ids.length || ids.some(id => !uuid.test(id))) return false;
  return db.transaction(async tx => {
    const [session] = await tx.select({ sk: attendanceSession.sk }).from(attendanceSession)
      .where(eq(attendanceSession.id, sessionId)).for("update");
    if (!session) return false;
    const allowed = await tx.select({ id: registrationSK.id }).from(registrationSK)
      .where(and(eligible(session.sk), inArray(registrationSK.id, ids))).for("share");
    if (allowed.length !== ids.length) return false;

    const values = ids.map(id => ({ registrationSKID: id, sessionId, recordedBy: actor, hadir: fd.get(`hadir_${id}`) === "on" }));
    // Record everyone on the first save. Later an unchanged checkbox must not overwrite a colleague's edit.
    const modified = values.filter(row => {
      const before = fd.get(`initial_${row.registrationSKID}`);
      return before === null || (before === "on") !== row.hadir;
    });
    await tx.insert(attendanceRecord).values(values).onConflictDoNothing({ target: [attendanceRecord.sessionId, attendanceRecord.registrationSKID] });
    if (modified.length) await tx.insert(attendanceRecord).values(modified).onConflictDoUpdate({
      target: [attendanceRecord.sessionId, attendanceRecord.registrationSKID],
      set: { hadir: sql`excluded.hadir`, recordedBy: actor, recordedAt: new Date() },
    });
    return true;
  });
}
