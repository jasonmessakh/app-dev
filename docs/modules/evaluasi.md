# Evaluasi staf

**PARTIALLY_IMPLEMENTED** · CONFIRMED untuk keberadaan dan perilaku yang terlihat dalam kode. Pengujian di bawah adalah skenario penerimaan kecuali hasil eksekusi dinyatakan pada laporan verifikasi klon.

Dua tabel menyediakan struktur evaluasi per semester. Implementasi pengguna berhenti pada lapisan skema.

| Area | Implementasi dalam snapshot |
|---|---|
| Data | hr_evaluation mereferensikan pegawai dan penilai di hr_employee. hr_evaluation_item menyimpan objective, bobot, rating, catatan dan urutan. |
| Antarmuka dan izin | Tidak ditemukan halaman evaluasi, aksi finalisasi, pengiriman notifikasi atau aturan akses penilai pada rute HR. |

## Alur dan aturan bisnis

1. Constraint skema membatasi satu evaluasi per pegawai/periode dan format YYYY-S1 atau YYYY-S2. Nilai status yang diterima adalah draft, diajukan dan final.
2. Skema tidak menunjukkan siapa yang boleh memindahkan status atau formula nilai akhir.

## Skenario penerimaan

- Cocokkan definisi unik, status, periode dan relasi dalam schema-hr.ts dengan migrasi. Setelah spesifikasi disepakati, tambahkan uji akses penilai, perhitungan dan finalisasi.

## Batas dan keputusan terbuka

- Skala rating, penjumlahan bobot, visibilitas dan mekanisme penguncian adalah NEEDS_CONFIRMATION.

## Sumber implementasi

- `src/db/schema-hr.ts`
- `drizzle/0000_unified_hr.sql`
- `src/app/hr/admin/[section]/page.tsx`
