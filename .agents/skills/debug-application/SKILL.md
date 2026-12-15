---
name: debug-application
description: Mendiagnosis kegagalan build, login, akses modul, data atau alur bisnis Eunike dari bukti yang dapat diulang.
---

# Penelusuran galat

1. Catat perintah/pintu masuk, versi Node, dependensi, kondisi fixture, peran dan gejala. Simpan pesan galat yang disanitasi dan lokasi baris yang relevan.

2. Cari lapisan gagal pertama: install, typecheck, build, halaman, action, layanan, DB atau berkas. Bedakan pemetaan role portal lama dari kode HR bila gejala terkait akses.

3. Ulangi jalur normal pada salinan lokal dengan data sintetis. Untuk masalah instalasi, cocokkan npm ci --legacy-peer-deps dengan Dockerfile; untuk migrasi, periksa hash jurnal dan view yang dipakai.

4. Buktikan perbaikan terkecil pada pemanggil yang mengalami gejala; tambahkan kasus regresi spesifik bila belum tertangkap. Cek komponen lain yang menggunakan fungsi sama.

5. Catat fakta dan dugaan secara terpisah. Laporkan penyebab, perubahan, perintah sebelum/sesudah dan hal yang tetap perlu lingkungan lain.
