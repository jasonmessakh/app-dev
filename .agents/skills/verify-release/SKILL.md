---
name: verify-release
description: Memverifikasi kesiapan paket atau rilis lokal Eunike, termasuk build standalone, dependensi, DB dan deployment readiness.
---

# Verifikasi rilis

1. Tetapkan artefak dan revisi pembanding; periksa file sumber, lockfile, skema/jurnal, SQL view, public dan konfigurasi Docker yang diperlukan. Periksa pengecualian terhadap folder runtime, cache, file rahasia dan bukti privat.

2. Jalankan instalasi terkunci sesuai Dockerfile, typecheck, tes domain/portal, integrasi di DB uji, check:docs dan build. Catat hambatan per perintah.

3. Pada lingkungan lokal terisolasi, cocokkan layout output standalone dan penyalinan public serta .next/static di Dockerfile. Gunakan DB/volume baru untuk smoke test. Compose memakai nama container dan volume eksplisit; pastikan tidak menggunakan penyimpanan lama.

4. Uji alur publik, login tiap peran yang dipakai, guard detail/ekspor dan lampiran dengan data sintetis. Periksa konfigurasi origin, status health, lokasi log, kesiapan salinan DB dan volume serta prosedur restore.

5. Bandingkan paket kerja dengan revisi Git atau isi ZIP rilis sebelumnya memakai pemeriksaan di docs/development/documentation-sync.md. Periksa dokumen pemilik modul serta dokumen yayasan yang terdampak. Buka dokumen keluaran dan periksa contoh alur, PDF gabungan, dan status UAT sebelum mengemas ZIP.

6. Sebutkan bukti build, startup, migrasi, uji terpisah dan UAT. Catat risiko tersisa serta cara rollback sesuai versi aplikasi dan DB. Perlakukan verifikasi sebagai langkah lokal; deployment memerlukan otorisasi terpisah.
