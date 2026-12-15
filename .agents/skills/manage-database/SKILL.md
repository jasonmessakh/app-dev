---
name: manage-database
description: Meninjau dan mengubah skema PostgreSQL, migrasi Drizzle, data referensi atau view HR pada Eunike.
---

# Pengelolaan basis data

1. Baca src/db/AGENTS.md, drizzle.config.ts dan release.ts. Cocokkan model domain, tabel fisik, FK, indeks, snapshot dan dua file SQL view HR.

2. Petakan konsumen sebelum mengubah kolom atau view. Identifikasi default untuk baris lama, backfill, batas transaksi, penguncian dan cara memulihkan kegagalan.

3. Untuk perubahan baru yang diotorisasi, hasilkan migrasi lanjutan sesuai konfigurasi. Periksa SQL hasil generator dan jurnal, terutama DROP, perubahan nullable dan FK. Pertahankan checksum rilis sebelumnya.

4. Gunakan PostgreSQL lokal terisolasi. Periksa DB target tanpa mencetak connection string, uji pemasangan kosong, peningkatan atas data sintetis versi lama dan pengulangan rilis. Lihat batas pemeriksaan db:check di release.ts.

5. Perbarui kamus data, ERD, inventaris migrasi, dampak terhadap modul dan catatan verifikasi. Dokumentasikan relasi aplikasi terpisah dari FK database.
