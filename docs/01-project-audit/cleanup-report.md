# Laporan restrukturisasi clone

Pekerjaan mempertahankan jalur URL, import Next.js, migrasi, file fixture, template visual, dan nama aset publik. Perubahan kode aplikasi terpusat pada dua ekspor SK. Keduanya mengulang aturan pengutipan nilai yang sama. Ekspor pendaftaran juga punya perlakuan khusus untuk Date. Fungsi bersama baru di src/lib/sk-csv.ts memuat kedua aturan tanpa mengubah pembentukan baris, guard, kueri, nama unduhan, header HTTP, BOM atau CRLF.

| Area | Sebelum | Sesudah dan alasan |
|---|---|---|
| Ekspor SK | Dua fungsi lokal cell dalam src/app/admin/export/route.ts dan src/app/admin/absensi/export/route.ts | Kedua handler mengimpor fungsi dari src/lib/sk-csv.ts. Pendaftaran memanggil registrationCsvCell, absensi memanggil skCsvCell setelah fmtTgl. Ekspor HR mempunyai aturan formula dan kutip tersendiri. |
| Panduan pengembangan | AGENTS.md, README.md dan checkpoint awal | Panduan asli dipertahankan, ditambah navigasi dokumentasi, aturan tingkat modul, skill, templat dan perintah pemeriksaan. |
| Dokumentasi | docs berisi checkpoint, runbook, lisensi, dan dokumentasi yayasan | Direktori tematik baru untuk arsitektur, produk, modul, skema, API, keamanan, pengujian, operasi dan tata kelola. Catatan lama berada pada jalur semula agar tautan dari paket yayasan tetap berlaku. |
| Pengujian | Lima berkas suite asli | Lima suite tetap utuh. tests/sk/csv.test.mjs memeriksa kontrak serialisasi yang diekstrak. |
| Manifest paket | Perintah asal pada package.json | Tambahan skrip pengembang untuk dokumentasi dan regresi. Daftar dependensi serta package-lock.json dipertahankan. |
| Alat | Tidak ada direktori alat generasi dokumentasi tingkat repo | scripts berisi pemeriksaan Node dan pembuat draf. tools berisi pemeriksaan DB dan checksum Python. Keduanya bekerja dari source checkout. |

**Perpindahan, penggantian nama dan penghapusan berkas asal:** 0. Tiga kelompok berkas memiliki byte identik. public/icons/logo-full.png dan public/brand/logo-horizontal.png serta public/icons/logo-mark.png dan public/brand/favicon.png mempunyai URL publik berbeda. Dua layout staf dan wawancara berbagi isi tetapi menandai dua segmen Next. Ketiganya dipertahankan. Pemindaian impor langsung juga tidak menemukan pemakaian better-auth atau nodemailer dalam src. Penghapusan paket tersebut ditunda karena lockfile dan proses build adalah bagian dari baseline.

[Rincian file asal versus clone](delivery-manifest.json) mencatat hash sebelum dan sesudah. [Validasi akhir](final-validation.md) mencatat build, pengujian dan keterbatasan pemeriksaan.
