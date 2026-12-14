"use server";
import { z } from "zod/v4";
import { revalidatePath } from "next/cache";
import { readProof } from "../proof-storage";
import { requireUser } from "@/hr/auth";
import { pool } from "@/hr/db";
import { ensure, requestSegments } from "@/hr/domain";
import {
  preview,
  submit,
  decide,
  type Preview,
  type Proof,
} from "@/hr/leave-service";
import { correctRequest } from "@/hr/request-correction";
import { requestDetail } from "@/hr/queries";
import { failure, type Result } from "./common";
const schema = z.object({
  type: z.string().min(1).max(40),
  start: z.iso.date(),
  end: z.iso.date(),
  segment: z.enum(requestSegments),
  reason: z.string().trim().min(3).max(2000),
});
export async function previewAction(form: FormData): Promise<Result<Preview>> {
  try {
    const u = await requireUser("KARYAWAN");
    const p = schema.safeParse(Object.fromEntries(form));
    ensure(
      p.success,
      "Lengkapi jenis, tanggal, durasi dan alasan minimal 3 karakter.",
    );
    return {
      ok: true,
      message: "Perhitungan siap ditinjau.",
      data: await preview(pool, u, p.data),
    };
  } catch (e) {
    return failure(e);
  }
}
export async function submitAction(
  form: FormData,
): Promise<Result<{ id: string }>> {
  try {
    const u = await requireUser("KARYAWAN");
    const p = schema.safeParse(Object.fromEntries(form));
    ensure(p.success, "Data pengajuan tidak valid.");
    const key = z.uuid().safeParse(form.get("key"));
    ensure(key.success, "Kunci pengajuan tidak valid.");
    let proof: Proof | undefined;
    const f = form.get("proof");
    if (f instanceof File && f.size) {
      ensure(f.size <= 5 * 1024 * 1024, "Lampiran maksimal 5 MB.");
      const buffer = Buffer.from(await f.arrayBuffer());
      const mime =
        buffer.subarray(0, 5).toString() === "%PDF-"
          ? "application/pdf"
          : buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255
            ? "image/jpeg"
            : buffer
                  .subarray(0, 8)
                  .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
              ? "image/png"
              : "";
      ensure(mime, "Lampiran harus berupa PDF, JPG, atau PNG asli.");
      proof = {
        buffer,
        mime,
        name: f.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 120),
      };
    }
    const id = await submit(
      u,
      p.data,
      key.data,
      String(form.get("fingerprint") || ""),
      proof,
    );
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: "Pengajuan dikirim kepada pemberi persetujuan.",
      data: { id },
    };
  } catch (e) {
    return failure(e);
  }
}
export async function decisionAction(form: FormData): Promise<Result> {
  try {
    const u = await requireUser();
    const s = z
      .object({
        id: z.uuid(),
        version: z.coerce.number().int().positive(),
        action: z.enum([
          "APPROVE",
          "REJECT",
          "WITHDRAW",
          "CANCEL",
          "APPROVE_CANCEL",
          "REJECT_CANCEL",
        ]),
        note: z.string().max(2000).default(""),
      })
      .safeParse(Object.fromEntries(form));
    ensure(s.success, "Tindakan tidak valid.");
    await decide(
      u,
      s.data.id,
      s.data.version,
      s.data.action,
      s.data.note.trim(),
    );
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: s.data.action === "WITHDRAW" ? "Permohonan berhasil ditarik." : "Status berhasil diperbarui.",
    };
  } catch (e) {
    return failure(e);
  }
}
export async function correctRequestAction(form: FormData): Promise<Result> {
  try {
    const actor = await requireUser("ATASAN_1");
    const data = z.object({
      id: z.uuid(),
      version: z.coerce.number().int().positive(),
      typeId: z.string().min(1).max(40),
      segment: z.enum(["AM", "PM", "FULL"]),
      reason: z.string().trim().min(3).max(2000),
      expectedAvailableAfter: z.string().trim().min(1).transform(Number).pipe(z.number().finite()),
    }).safeParse(Object.fromEntries(form));
    ensure(data.success, "Pilih jenis dan durasi cuti serta isi alasan koreksi minimal 3 karakter.");
    const { id, version, typeId, segment, reason, expectedAvailableAfter } = data.data;
    await correctRequest(actor, id, version, typeId, segment, reason, expectedAvailableAfter);
    revalidatePath("/", "layout");
    return { ok: true, message: "Koreksi tersimpan. Saldo dan rekap karyawan sudah diperbarui." };
  } catch (error) {
    return failure(error);
  }
}

export async function downloadAction(
  id: string,
): Promise<Result<{ name: string; mime: string; base64: string }>> {
  try {
    const u = await requireUser();
    ensure(z.uuid().safeParse(id).success, "ID tidak valid.");
    await requestDetail(u, id);
    const file = (
      await pool.query("SELECT * FROM hr_attachment WHERE request_id=$1", [id])
    ).rows[0];
    ensure(file, "Lampiran tidak ditemukan.");
    return {
      ok: true,
      message: "Lampiran tersedia.",
      data: {
        name: file.file_name,
        mime: file.mime,
        base64: (await readProof(file.file_key)).toString("base64"),
      },
    };
  } catch (e) {
    return failure(e);
  }
}
