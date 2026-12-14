"use server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { transaction } from "../db";
import { ensure } from "../domain";
import { failure, type Result } from "./common";

export async function passwordAction(form: FormData): Promise<Result> {
  try {
    const user = await getCurrentUser();
    ensure(user, "Silakan masuk kembali.");
    const old = String(form.get("old") ?? "");
    const next = String(form.get("password") ?? "");
    ensure(next.length >= 12 && next.length <= 256 && next !== old, "Pilih kata sandi baru yang berbeda, sepanjang 12–256 karakter.");
    ensure(next === form.get("confirm"), "Konfirmasi kata sandi baru belum cocok.");
    await transaction(async c => {
      const { rows } = await c.query("SELECT password_hash FROM auth_account WHERE id=$1 AND active FOR UPDATE", [user.id]);
      ensure(rows.length && verifyPassword(old, rows[0].password_hash), "Kata sandi saat ini tidak cocok.");
      await c.query("UPDATE auth_account SET password_hash=$2,must_change_password=false WHERE id=$1", [user.id, hashPassword(next)]);
      await c.query("DELETE FROM auth_session WHERE account_id=$1", [user.id]);
    });
    (await cookies()).delete("eunike_session");
    return { ok: true, message: "Kata sandi diperbarui. Silakan masuk kembali." };
  } catch (e) { return failure(e); }
}
