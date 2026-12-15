---
name: develop-api
description: Merawat kontrak HTTP, unduhan CSV, dan antarmuka server actions di aplikasi Eunike.
---

# Pengembangan antarmuka

1. Temukan handler di src/app melalui rg --files dengan pola route.ts. Catat metode yang diekspor, path hasil segment, header, guard dan bentuk body.

2. Untuk server action, identifikasi nama fungsi, field FormData, redirect atau hasil yang dilihat pemanggil. Dokumentasikan sebagai aksi server. Pisahkan kontrak HTTP yang stabil dari protokol internal Next.

3. Untuk ekspor, pertahankan urutan kolom, encoding/BOM, kutip CSV, filename dan perilaku data kosong bila sudah digunakan. Periksa otorisasi langsung di handler.

4. Verifikasi respons dan tipe konten pada instance lokal dengan data sintetis serta peran yang dibolehkan/ditolak. Jangan rekam session cookie atau isi data keluarga.

5. Perbarui inventaris, spesifikasi OpenAPI untuk handler yang dapat diverifikasi, pemanggil dan pemeriksaan kompatibilitas.

## Pendaftaran Anak dan aktivasi SK

Bedakan `submitVisiMisi`, `submitPendaftaran`, `submitIsian` dan `kirimDU` untuk formulir publik dan Member. ID keluarga serta pengaju berasal dari sesi. Verifikasi undangan individu secara terpisah. Dokumentasikan efek transaksi dan pembaruan rute portal di katalog aksi server. Lihat [Tahap 0](../../../docs/qa/tahap-0.md).
