---
name: develop-frontend
description: Mengubah halaman atau komponen React/Next Eunike, termasuk formulir, navigation dan state interaksi.
---

# Pengembangan frontend

1. Tentukan segmen App Router dan layout induk. Telusuri page, komponen klien, action, tipe masukan serta status respons.

2. Gunakan Server Component untuk pembacaan yang sesuai dan pisahkan interaksi klien pada batas yang dibutuhkan. Pertahankan guard dan validasi pada server.

3. Pakai StaffShell untuk pola staf atau BrandShell untuk keluarga sesuai layout yang telah dipilih. Untuk formulir dinamis, periksa src/components/form-renderer.tsx dan parseForm.

4. Pertahankan tautan, query string, urutan fokus, state pending/validasi, redirect dan penyimpanan draf per formulir bila sudah digunakan.

5. Uji keyboard dan perangkat sempit/lebar, error server dan refresh. Jalankan typecheck/build, lalu perbarui inventaris halaman dan komponen.

## Pendaftaran Anak dan aktivasi SK

Uji Pendaftaran Anak di portal Member pada dua sesi. Tampilkan aksi lanjutan hanya untuk pengaju, status untuk pasangan dan isian individu hanya untuk penerima. Pisahkan draf pengguna publik. Jangan simpan draf Member di perangkat bersama. Tampilkan usia sebagai keterangan dan segarkan progres setelah kiriman. Lihat [Tahap 0](../../../docs/qa/tahap-0.md).
