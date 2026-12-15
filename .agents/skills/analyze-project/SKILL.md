---
name: analyze-project
description: Menganalisis sumber Eunike saat diminta memetakan modul, dependensi, alur aktif atau perbedaan antarversi.
---

# Analisis proyek

1. Baca AGENTS.md, README.md dan status modul. Gunakan rg --files --hidden untuk menetapkan ruang pencarian dan catat versi/arsip yang diaudit.

2. Bandingkan package.json dengan package-lock.json, konfigurasi Next/Drizzle dan Docker. Bedakan dependensi terdaftar dari library yang diimpor pada runtime.

3. Pilih rute representatif per alur, lalu ikuti page, action, service, schema/SQL dan test. Telusuri semua route.ts untuk permukaan HTTP tersendiri.

4. Periksa kartu maintenance dan model data tanpa pemanggil operasional. Tulis bukti berupa jalur dan simbol, label tingkat kepastian dan status implementasi di dokumen modul.

5. Bandingkan dengan checkpoint historis; tulis konflik beserta bukti versi saat ini. Laporkan pemeriksaan statis terpisah dari pengujian eksekusi.
