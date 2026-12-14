"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/hr/db";
import { requireRole } from "@/lib/auth";
import { isWaAction, validateTemplate, waActions } from "@/lib/wa-template";

const path = "/admin/pengaturan";
const value = (form: FormData, key: string) => String(form.get(key) ?? "");
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function saveReason(form: FormData) {
  await requireRole(["admin"], path);
  const id = value(form, "id");
  const label = value(form, "label").trim();
  const order = value(form, "urutan");
  const active = form.has("aktif");
  if (!uuid.test(id) || !label || label.length > 80 || !/^\d{1,5}$/.test(order)) redirect(path + "?hasil=isian");
  try {
    if (value(form, "new") === "1") {
      await pool.query("INSERT INTO absensi_alasan(id, label, urutan, aktif) VALUES($1, $2, $3, $4) ON CONFLICT(id) DO NOTHING",
        [id, label, Number(order), active]);
    } else {
      const result = await pool.query(
        "UPDATE absensi_alasan SET label=$2, urutan=$3, aktif=$4 WHERE id=$1 AND label=$5 AND urutan=$6 AND aktif=$7",
        [id, label, Number(order), active, value(form, "oldLabel"), Number(value(form, "oldOrder")), value(form, "oldActive") === "true"]);
      if (!result.rowCount) redirect(path + "?hasil=berubah");
    }
  } catch (error) {
    if ((error as { code?: string }).code === "23505") redirect(path + "?hasil=duplikat");
    throw error;
  }
  revalidatePath(path);
  redirect(path + "?hasil=alasan");
}

export async function saveWaTemplate(form: FormData) {
  await requireRole(["admin"], path);
  const action = value(form, "action");
  const body = value(form, "body").trim();
  const original = value(form, "original").replace(/\r\n/g, "\n");
  if (!isWaAction(action) || validateTemplate(action, body)) redirect(path + "?hasil=template-invalid");
  const normalized = body.replace(/\r\n/g, "\n");
  const result = await pool.query(
    `INSERT INTO sk_wa_template(action_key, body)
     SELECT $1::text, $2::text WHERE $3::text=$4 OR EXISTS (SELECT 1 FROM sk_wa_template WHERE action_key=$1)
     ON CONFLICT(action_key) DO UPDATE SET body=EXCLUDED.body WHERE sk_wa_template.body=$3
     RETURNING action_key`, [action, normalized, original, waActions[action].body]);
  if (!result.rowCount) redirect(path + "?hasil=berubah");
  revalidatePath(path);
  revalidatePath("/admin/visi-misi");
  revalidatePath("/admin/pendaftaran/[id]", "page");
  redirect(path + "?hasil=template");
}
