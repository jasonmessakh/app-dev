import { sql } from "drizzle-orm";
import { db } from "./index";
import { setting } from "./schema";
async function main() {
  const defaults = [
    { category: "pilihan_sk", label: "SK Kelapa Gading – Graha Gepembri, Kelapa Gading, Jakarta Utara", value: "gading", sorting: 1 },
    { category: "pilihan_sk", label: "SK Grand Wisata – GKI Grand Wisata, Tambun Selatan, Kab. Bekasi", value: "grand_wisata", sorting: 2 },
    { category: "pilihan_sk", label: "SK Athalia – Sekolah Athalia, Melati Mas, Tangerang", value: "athalia", sorting: 3 },
    { category: "visi_misi_jadwal", label: "Sabtu, 16 Januari 2027 di SK Gading", extra: { tanggal: "2027-01-16" }, sorting: 1 },
    { category: "visi_misi_jadwal", label: "Minggu, 17 Januari 2027 di SK Grand Wisata", extra: { tanggal: "2027-01-17" }, sorting: 2 },
    { category: "visi_misi_jadwal", label: "Sabtu, 30 Januari 2027 di SK Athalia", extra: { tanggal: "2027-01-30" }, sorting: 3 },
    { category: "periode_sk", label: "Periode 2027", value: "2027", sorting: 1 },
  ];
  await db.transaction(async tx => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(701182)`);
    const existing = new Set((await tx.select({category: setting.category}).from(setting)).map(row => row.category));
    const missing = defaults.filter(item => !existing.has(item.category));
    if (missing.length) await tx.insert(setting).values(missing);
  });
  console.log("Seed selesai"); process.exit(0);
}
main();
