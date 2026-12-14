# Absensi anggota • 8 Desember 2026

Basis paket SuperApp-Release-with-Documentation-Blueprint.zip. Perubahan lokal meliputi portal pengurus, laporan semester BPE/Super Admin, Pengaturan khusus Super Admin serta daftar agenda bulanan di HP. Kalender direkonstruksi dari perilaku rilis yang dijelaskan dalam percakapan.

Lihat [panduan modul](modules/absensi-anggota.md) dan [migrasi](database/migrations.md). Pada database lokal, gunakan npm ci --legacy-peer-deps dan npm run db:deploy sebelum menjalankan aplikasi. UAT pada perangkat pengurus masih terbuka.

## Pemeriksaan paket

Node 24, PostgreSQL 17 lokal dan data sintetis. Instalasi terkunci, build produksi Next.js, pemeriksaan tipe, check:local, check:docs dengan pembanding ZIP serta migrasi database baru berhasil. Lima pengujian pada tests/sk/member-attendance.integration.ts, member-report.integration.ts dan member-report.test.ts lulus, termasuk sesi serentak, izin grup, konflik versi, batas semester dan ekspor. Regresi database HR (23), SK (5) dan kalender (1) lulus. Uji interaksi end-to-end pada perangkat tester, pengiriman WhatsApp dan penerimaan yayasan masih terbuka.
