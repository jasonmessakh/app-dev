import { createHmac } from "node:crypto";
import type { Role } from "../schema-auth";

export const demoDomain = "demo.eunike.test";

/** Resolve only when a synthetic seed or its four gated fixture registrations need a credential. */
export function getDemoInitialPassword(): string {
  let url: URL;
  try {
    url = new URL(process.env.DATABASE_URL ?? "");
  } catch {
    throw new Error("Atur DATABASE_URL untuk latihan demo.");
  }
  if (!/_(demo|test)$/.test(url.pathname)) throw new Error("Sandi latihan hanya tersedia pada database demo atau tes.");
  const configured = process.env.EUNIKE_DEMO_PASSWORD;
  if (configured !== undefined) {
    if (configured.trim().length < 12 || configured.length > 256) throw new Error("Gunakan sandi demo 12 sampai 256 karakter.");
    return configured;
  }
  if (!url.password) throw new Error("Atur EUNIKE_DEMO_PASSWORD saat koneksi latihan tidak memakai sandi.");
  let key: string;
  try {
    key = decodeURIComponent(url.password);
  } catch {
    throw new Error("Pengodean sandi pada DATABASE_URL latihan tidak valid.");
  }
  return createHmac("sha256", key).update("eunike:synthetic-demo:initial:v1:" + url.pathname).digest("base64url");
}

// Identitas data latihan stabil saat seed diulang. Token formulir tetap acak.
export function demoId(kind: "account" | "registration", number: number) {
  const prefix = kind === "account" ? "de402027" : "de412027";
  return `${prefix}-daf0-4100-a000-${String(number).padStart(12, "0")}`;
}

// Pilihan keluarga latihan merujuk ke UUID pada master operasional.
export const demoGroupIds = {
  kbkKg: "8e172937-ea1f-4a74-bc58-6d795b0946ad",
  kbkAthalia: "0eb3969b-6173-4193-9421-45624029412c",
  turraOrtu: "c2f2827e-4718-424a-84de-125a2704a36e",
  skYusuf: "6ca66683-42ac-4c9c-8e7c-af5b6cf4fda3",
};

type Employee = {
  login: string; name: string; department: string; manager?: string;
  extra?: string[]; portal?: Role[];
};

// Atasan langsung ditempatkan sebelum bawahannya.
export const employees: Employee[] = [
  { login: "mira", name: "Mira Larasati", department: "EUNIKE", extra: ["atasan_2", "atasan_1"] },
  { login: "daniel", name: "Daniel Wirawan", department: "SK", manager: "mira", extra: ["atasan_1"] },
  { login: "sinta", name: "Sinta Permata", department: "EUREKA", manager: "mira", extra: ["atasan_1"] },
  { login: "nara", name: "Nara Wijaya", department: "EUNIKE", manager: "mira", extra: ["hrd"] },
  { login: "tia", name: "Tia Santika", department: "SK", manager: "daniel", portal: ["karyawan"] },
  { login: "bayu", name: "Bayu Adinata", department: "SK", manager: "daniel", portal: ["interviewer"] },
  { login: "livia", name: "Livia Kusuma", department: "SK", manager: "daniel" },
  { login: "rio", name: "Rio Mahardika", department: "EUREKA", manager: "sinta" },
  { login: "elsa", name: "Elsa Pramesti", department: "RSK", manager: "sinta" },
  { login: "dimas", name: "Dimas Utama", department: "RSK", manager: "sinta" },
];

export const cases = [
  ["Arga Wisesa", "Maya Kirana", "Ara Wisesa", "Keluarga menyesuaikan waktu pendampingan sebelum mendaftar."],
  ["Beni Utomo", "Lina Kartika", "Niko Utomo", "Keluarga akan pindah kota dan memilih berhenti."],
  ["Candra Satria", "Rani Melati", "Laras Satria", "Baru mengirim pendaftaran, menunggu formulir pribadi dan referensi."],
  ["Damar Surya", "Tari Amalia", "Nara Surya", "Form ayah dan referensi pertama selesai. Ibu dan referensi kedua belum mengisi."],
  ["Evan Pradana", "Nina Sasmita", "Mika Pradana", "Wawancara tatap muka telah dijadwalkan."],
  ["Fajar Wibowo", "Sari Anggita", "Tesa Wibowo", "Sesi tatap muka dibatalkan dan diganti wawancara daring."],
  ["Gilang Saputra", "Vina Lestari", "Kian Saputra", "Wawancara selesai. BPE masih menimbang kesiapan jadwal keluarga."],
  ["Hendra Baskara", "Rita Ayuning", "Bima Baskara", "Wawancara selesai. Jadwal keluarga belum sesuai dengan pertemuan rutin."],
  ["Ivan Mahesa", "Dina Puspita", "Yara Mahesa", "Diterima. Keluarga menunggu pengisian daftar ulang."],
  ["Jovan Aditya", "Wina Anggraini", "Raka Aditya", "Kakak sudah menjadi anggota. Orang tua mendaftarkan anak kedua."],
] as const;
