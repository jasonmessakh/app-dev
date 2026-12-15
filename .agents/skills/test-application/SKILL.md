---
name: test-application
description: Memilih dan menjalankan pemeriksaan tipe, unit, integrasi dan regresi untuk perubahan Eunike.
---

# Pengujian

1. Turunkan matriks kasus dari perubahan. Pilih jalur sukses, input buruk, role, transisi status dan retry sesuai area dampak.

2. Gunakan lockfile dan toolchain Dockerfile. Jalankan npm run typecheck, npm run test:hr dan npm run test:portal untuk baseline yang relevan. Catat skip dan exit code.

3. Untuk integrasi, gunakan basis data baru berakhiran _test, direktori HR_PROOF_DIR sementara dan persiapan skema pada DB tersebut. Pastikan tabel akun/pegawai kosong sebelum test:hr:db. Lanjutkan test:sk:db setelah HR.

4. Untuk test:demo, gunakan data latihan yang di-seed khusus di lingkungan uji terpisah. Baca pemeriksaan seed-demo sebelum menjalankan. Uji interaktif dengan akun sintetis melalui halaman yang dipakai sehari-hari.

5. Jalankan npm run build untuk perubahan aplikasi. Bedakan instalasi terhambat, uji gagal, uji lulus, dan UAT manual. Rekam bukti versi dan kondisi yang bisa diulang.

## Pendaftaran Anak dan aktivasi SK

Di basis data lokal `_test` yang sudah dimigrasi dan berisi master grup, jalankan `npm run test:sk:db` dan `npm run test:sk:household-ui`. Uji orang tua yang mengirim serentak, pengaju di dua tab, dua anak terdaftar dan satu saudara, pergantian label periode, sandi awal dan pelepasan pendamping otomatis saat anak terakhir keluar. Bandingkan akun serta grup lama. Lihat [Tahap 0](../../../docs/qa/tahap-0.md).
