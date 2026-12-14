# Manajemen Grup · 9 Desember 2026

Basis pengerjaan adalah Eunike_SuperApp.zip, arsip rilis Absensi Anggota SK yang telah diganti namanya oleh pemilik. Perubahan meliputi pemilih modul Admin, halaman Manajemen Grup, layanan perubahan dan riwayat grup, migrasi PostgreSQL, panduan operasional, kamus data dan matriks UAT.

## Penerapan dan penerimaan

Gunakan salinan basis data yang sudah dicadangkan untuk uji peningkatan. Jalankan migrasi lewat mekanisme rilis proyek. Periksa jumlah relasi profil dan grup lama, tampilkan grup yang sudah ada, dan cocokkan satu laporan absensi sebelum dan sesudah peningkatan. Untuk penerimaan pengguna, gunakan [panduan grup](modules/group.md) dan [matriks UAT yayasan](dokumentasi-yayasan/06_Matriks_UAT.xlsx). Uji dengan akun BPE, Super Admin dan pengurus pada grup ujinya. Penerimaan pengguna di staging dan keputusan penerapan produksi masih terbuka.

## Verifikasi lokal

Pada Node 24.22.3 dan PostgreSQL 19 lokal, migrasi pada basis baru, peningkatan dari 0003 dengan tipe lama, dan pengulangan migrasi berhasil. Tipe lama tetap aktif. Suite Manajemen Grup memuat lima pengujian yang lulus, termasuk dua pelepasan pengurus serentak. Regresi integrasi HR (23), SK (5), kalender (1), impor master (1), serta paket pengujian absensi dan laporan anggota (5) lulus. Lihat skrip `test:groups` dan `tests/sk/group-management.integration.ts`.

Build produksi Next.js, pemeriksaan TypeScript, `npm run check:local` dan perbandingan dokumentasi dengan ZIP dasar lulus. Pemeriksa dokumentasi mencocokkan 43 aksi server dan memverifikasi PDF yayasan terhadap kelima sumber Word. Suite impor juga memeriksa bahwa impor ulang mempertahankan keputusan admin mengenai tipe grup.

Pada build produksi lokal, Chromium 158 berhasil membuat tipe dan grup sebagai Super Admin, menambahkan profil sebagai anggota, menunjuk pengurus, dan membuka riwayat. Pemeriksaan dengan sesi Admin BPE berhasil membuka keanggotaan profil dan memastikan kontrol katalog Super Admin tersembunyi. Akses langsung ke detail grup dari sesi Member dialihkan ke pintu masuk admin. Pengujian menggunakan data sintetis.
