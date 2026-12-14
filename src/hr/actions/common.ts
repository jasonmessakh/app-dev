import { BusinessError } from "@/hr/domain";
export interface Result<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
}
export function failure(e: unknown): Result<never> {
  if (e instanceof BusinessError) return { ok: false, message: e.message };
  if (e instanceof Error && "code" in e && e.code === "23505")
    return {
      ok: false,
      message: "Data sudah ada. Periksa email, kode, atau tanggal yang sama.",
    };
  console.error("Operation failed", e instanceof Error ? e.name : "Unknown");
  return {
    ok: false,
    message:
      "Operasi gagal. Periksa koneksi database dan log server, lalu coba kembali.",
  };
}
