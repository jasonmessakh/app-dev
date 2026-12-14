import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const DIR = process.env.UPLOAD_DIR ?? "/app/uploads";
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/** Simpan file ke volume Docker. Nanti cukup ganti isi fungsi ini untuk pindah ke S3/MinIO. */
export async function saveUpload(file: File, folder: string) {
  if (!ALLOWED.includes(file.type)) throw new Error("Format file harus JPG, PNG, WEBP, atau PDF");
  if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran file maksimal 5 MB");
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const rel = `${folder}/${randomUUID()}.${ext}`;
  await mkdir(path.join(DIR, folder), { recursive: true });
  await writeFile(path.join(DIR, rel), Buffer.from(await file.arrayBuffer()));
  return rel;
}
