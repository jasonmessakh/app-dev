import { skCsvCell } from "../../../../lib/sk-csv";
import { asc, eq } from "drizzle-orm";
import { db } from "../../../../db";
import { registrationSK } from "../../../../db/schema";
import { authAccount } from "../../../../db/schema-auth";
import { attendanceRecord, attendanceSession } from "../../../../db/schema-admin";
import { requireRole } from "../../../../lib/auth";
import { fmtTgl } from "../../../../lib/wa";

export const dynamic = "force-dynamic";

export async function GET() {
  await requireRole(["karyawan"], "/admin/absensi");
  const [sesi, rec] = await Promise.all([
    db.select().from(attendanceSession).orderBy(asc(attendanceSession.startsAt)),
    db.select({ r: attendanceRecord, suami: registrationSK.fullNameHusband, istri: registrationSK.fullNameWife, sk: registrationSK.pilihSK, by: authAccount.name })
      .from(attendanceRecord).innerJoin(registrationSK, eq(registrationSK.id, attendanceRecord.registrationSKID))
      .leftJoin(authAccount, eq(authAccount.id, attendanceRecord.recordedBy)),
  ]);
  const head = ["Waktu Sesi", "Judul", "SK Sesi", "Tempat", "Catatan Sesi", "Suami", "Istri", "SK Pasangan", "Hadir", "Dicatat Oleh", "Dicatat Pada"];
  const rows: unknown[][] = [];
  for (const s of sesi) {
    const base = [fmtTgl(s.startsAt), s.title, s.sk ?? "Semua", s.location, s.notes];
    const list = rec.filter((x) => x.r.sessionId === s.id).sort((a, b) => (a.suami ?? "").localeCompare(b.suami ?? ""));
    if (!list.length) rows.push([...base, "", "", "", "Belum diabsen", "", ""]);
    for (const x of list) rows.push([...base, x.suami, x.istri, x.sk, x.r.hadir ? "Hadir" : "Tidak hadir", x.by, fmtTgl(x.r.recordedAt)]);
  }
  const csv = "\uFEFF" + [head, ...rows].map((r) => r.map(skCsvCell).join(",")).join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="absensi-calon-sk-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
