"use server";
import { z } from "zod/v4";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/hr/auth";
import { transaction } from "@/hr/db";
import { ensure } from "@/hr/domain";
import { saveAccount, savePolicy, publishMandatory } from "@/hr/admin-service";
import { audit } from "@/hr/leave-service";
import { failure, type Result } from "./common";
const department = z.enum(["EUNIKE", "EUREKA", "SK", "RSK"]);
const year = z.coerce.number().int().min(2020).max(2100);
export async function accountAction(form: FormData): Promise<Result> {
  try {
    const u = await requireUser("SUPERADMIN");
    const s = z
      .object({
        id: z.uuid(),
        name: z.string().trim().min(2).max(120),
        email: z
          .email()
          .max(200)
          .transform((s) => s.toLowerCase()),
        code: z.string().trim().min(2).max(30),
        department: z.union([department, z.literal("")]),
        manager: z.union([z.uuid(), z.literal("")]),
        starts: z.iso.date(),
        ends: z.union([z.iso.date(), z.literal("")]).optional(),
        roles: z
          .array(
            z.enum(["KARYAWAN", "ATASAN_1", "ATASAN_2", "HRD"]),
          ),
      })
      .safeParse({ ...Object.fromEntries(form), roles: form.getAll("roles") });
    ensure(s.success, "Periksa email, nama, kode, tanggal dan role akun.");
    await saveAccount(u, {
      ...s.data,
      id: s.data.id,
      password: "",
      active: form.get("active") === "on",
    }, true);
    revalidatePath("/", "layout");
    return {
      ok: true,
      message:
        "Akun tersimpan. Terapkan kebijakan tahunan untuk menerbitkan hak karyawan baru.",
    };
  } catch (e) {
    return failure(e);
  }
}
export async function policyAction(form: FormData): Promise<Result> {
  try {
    const u = await requireUser("SUPERADMIN");
    const s = z
      .object({
        department,
        year,
        free: z.coerce.number().min(0).max(366),
        mandatory: z.coerce.number().min(0).max(366),
        expiry: z.iso.date(),
      })
      .safeParse(Object.fromEntries(form));
    ensure(
      s.success,
      "Isi tahun, kuota, departemen dan tanggal berlaku dengan benar.",
    );
    const dryRun = form.get("commit") !== "yes";
    const n = await savePolicy(u, s.data, dryRun);
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: `${dryRun ? "Pratinjau: kebijakan akan diterapkan" : "Kebijakan diterapkan"} kepada ${n} karyawan. Hak diberikan penuh; prorata belum diaktifkan.`,
    };
  } catch (e) {
    return failure(e);
  }
}
export async function typeAction(form: FormData): Promise<Result> {
  try {
    const u = await requireUser("SUPERADMIN");
    const s = z
      .object({
        id: z.string().min(1).max(40),
        deduction: z.enum(["FREE", "NONE"]),
        counting: z.enum(["WORKING", "CALENDAR"]),
        max: z.coerce.number().min(0.5).max(366),
        proof: z.coerce.number().min(0).max(366),
        backdate: z.coerce.number().int().min(0).max(365),
      })
      .safeParse(Object.fromEntries(form));
    ensure(s.success, "Aturan jenis tidak valid.");
    const active = form.get("active") === "on";
    const half = form.get("half") === "on";
    const full = form.get("full_day") === "on";
    const twoHours = form.get("two_hours") === "on";
    const fourHours = form.get("four_hours") === "on";
    ensure(!active || half || full || twoHours || fourHours,
      "Pilih minimal satu durasi sebelum mengaktifkan jenis ini.");
    await transaction(async (c) => {
      const x = s.data;
      const changed = await c.query(
        "UPDATE hr_leave_type SET active=$2,deduction=$3,counting=$4,max_days=$5,proof_after=$6,backdate_days=$7,half_day=$8,full_day=$9,two_hours=$10,four_hours=$11,version=version+1 WHERE id=$1",
        [
          x.id,
          active,
          half || full ? x.deduction : "NONE",
          x.counting,
          x.max,
          x.proof,
          x.backdate,
          half, full, twoHours, fourHours,
        ],
      );
      ensure(changed.rowCount, "Jenis tidak ditemukan.");
      await audit(c, u.id, "TYPE_CHANGED", x.id, {
        active, half_day: half, full_day: full, two_hours: twoHours, four_hours: fourHours,
      });
    });
    revalidatePath("/", "layout");
    return {
      ok: true,
      message:
        "Aturan tersimpan. Pengajuan pending dengan aturan lama perlu diajukan ulang.",
    };
  } catch (e) {
    return failure(e);
  }
}
export async function calendarAction(form: FormData): Promise<Result> {
  try {
    const u = await requireUser("SUPERADMIN");
    const op = form.get("operation");
    await transaction(async (c) => {
      if (op === "verify") {
        const y = year.safeParse(form.get("year"));
        ensure(y.success, "Tahun tidak valid.");
        await c.query(
          "INSERT INTO hr_calendar_year(year,verified,version) VALUES($1,$2,1) ON CONFLICT(year) DO UPDATE SET verified=EXCLUDED.verified,version=hr_calendar_year.version+1",
          [y.data, form.get("verified") === "on"],
        );
        await audit(c, u.id, "CALENDAR_VERIFIED", String(y.data));
      } else {
        const s = z
          .object({
            date: z.iso.date(),
            department: z.union([department, z.literal("")]),
            name: z.string().min(3).max(150),
            kind: z.enum(["NATIONAL", "FOUNDATION", "COLLECTIVE"]),
            source: z.string().min(3).max(500),
          })
          .safeParse(Object.fromEntries(form));
        ensure(s.success, "Lengkapi tanggal, nama dan sumber hari libur.");
        const x = s.data;
        await c.query(
          "INSERT INTO hr_calendar_day(id,date,department_id,name,kind,source) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(date,department_id) DO UPDATE SET name=EXCLUDED.name,kind=EXCLUDED.kind,source=EXCLUDED.source",
          [
            randomUUID(),
            x.date,
            x.department || null,
            x.name,
            x.kind,
            x.source,
          ],
        );
        await c.query(
          "INSERT INTO hr_calendar_year(year,verified,version) VALUES($1,false,1) ON CONFLICT(year) DO UPDATE SET verified=false,version=hr_calendar_year.version+1",
          [Number(x.date.slice(0, 4))],
        );
        await audit(c, u.id, "CALENDAR_CHANGED", x.date, {
          department: x.department,
        });
      }
    });
    revalidatePath("/", "layout");
    return {
      ok: true,
      message:
        op === "verify"
          ? "Status verifikasi kalender tersimpan."
          : "Libur tersimpan. Verifikasi ulang kalender sebelum dipakai.",
    };
  } catch (e) {
    return failure(e);
  }
}
export async function mandatoryAction(form: FormData): Promise<Result> {
  try {
    const u = await requireUser("SUPERADMIN");
    const s = z
      .object({
        department,
        year,
        key: z.uuid(),
        dates: z.string().min(10).max(400),
      })
      .safeParse(Object.fromEntries(form));
    ensure(s.success, "Lengkapi departemen, tahun dan tanggal.");
    const dryRun = form.get("commit") !== "yes";
    const n = await publishMandatory(
      u,
      { ...s.data, dates: s.data.dates.split(/[\s,]+/).filter(Boolean) },
      dryRun,
    );
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: n
        ? `${dryRun ? "Pratinjau: cuti wajib akan ditetapkan" : "Cuti wajib ditetapkan"} untuk ${n} karyawan.`
        : "Batch ini sudah dipublikasikan.",
    };
  } catch (e) {
    return failure(e);
  }
}
