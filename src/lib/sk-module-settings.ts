import { pool } from "@/hr/db";
import { isWaAction, waActions, type WaAction } from "./wa-template";

export async function loadWaTemplates() {
  const bodies = Object.fromEntries(
    Object.entries(waActions).map(([key, entry]) => [key, entry.body])
  ) as Record<WaAction, string>;
  const result = await pool.query<{ action_key: string; body: string }>("SELECT action_key, body FROM sk_wa_template");
  for (const row of result.rows) {
    if (isWaAction(row.action_key)) bodies[row.action_key] = row.body;
  }
  return bodies;
}

export type AbsenceReason = { id: string; label: string; urutan: number; aktif: boolean };

export async function listAllReasons() {
  return (await pool.query<AbsenceReason>(
    "SELECT id, label, urutan, aktif FROM absensi_alasan ORDER BY urutan, label, id"
  )).rows;
}
