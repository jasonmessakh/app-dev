---
name: develop-module
description: Mengembangkan atau memperluas modul Eunike dengan memetakan rute, tabel, izin dan integrasi yang sudah tersedia.
---

# Pengembangan modul

1. Baca docs/development/workflow.md dan dokumen modul terkait. Tulis aktor, kebutuhan baru dan satu kriteria penerimaan yang dapat diuji.

2. Cari kata domain di src/app, src/hr, src/db dan tests. Periksa rute lama, kartu maintenance, peran dan status data sebelum memutuskan perluasan.

3. Isi rencana dalam dokumen modul. Untuk modul baru, gunakan node scripts/scaffold-module.mjs nama-modul. Pilih lokasi UI, layanan, guard dan tipe data mengikuti alur paling dekat.

4. Implementasikan irisan dari UI sampai penyimpanan. Gunakan identitas otoritatif yang benar, validasi transisi dan tangani pengiriman ulang. Perbarui pemanggil dan daftar navigasi yang relevan.

5. Uji kriteria penerimaan, penolakan dan kompatibilitas data lama. Tutup melalui docs/development/documentation-sync.md dengan bukti dan catatan status.

Untuk modul terjadwal, ikuti kontrak di docs/calendar.md dan isi bagian integrasi kalender dalam templates/module.md. Sertakan pengujian perubahan jadwal, pembatalan, peserta dan visibilitas per peran.

## Pendaftaran Anak dan aktivasi SK

Telusuri satu pengajuan dari Visi Misi sampai aktivasi. Cocokkan relasi orang tua terverifikasi di portal dengan roster absensi. Pisahkan pengaju, pasangan pemantau, penerima individu dan BPE. Status bersama tampil pada setiap anak bertanda Ya. Parent Control belum tersedia. Lihat [Tahap 0](../../../docs/qa/tahap-0.md).
