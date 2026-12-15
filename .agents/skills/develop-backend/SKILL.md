---
name: develop-backend
description: Menerapkan aturan bisnis server Eunike pada server actions, kueri, transaksi, penyimpanan atau layanan domain.
---

# Pengembangan backend

1. Ikuti pemanggil aksi ke fungsi pemilik aturan. SK memakai Drizzle di banyak aksi; HR memusatkan aturan cuti di src/hr/domain.ts, leave-service.ts dan admin-service.ts.

2. Tentukan tipe masukan, aktor, akses per objek dan urutan transisi sebelum menulis DB. Gunakan parameter kueri atau builder, serta guard pada aksi server yang dapat dipanggil.

3. Untuk mutasi lintas tabel, gunakan klien transaksi yang sama. Periksa failure/rollback, persaingan dua permintaan, pencabutan akses dan berkas yang terlanjur tersimpan.

4. Pertahankan kontrak pemanggil untuk redirect, Result atau FormState. Perbarui cache/rute yang menampilkan data setelah commit sesuai pola modul.

5. Uji logika domain dan jalur integrasi pada DB sintetis. Dokumentasikan hasil, efek samping dan batas penanganan kesalahan.

## Pendaftaran Anak dan aktivasi SK

Pakai `memberHousehold`, `ownsApplication` dan `individualRecipient` pada operasi yang relevan. Kunci Visi Misi saat menyimpan pendaftaran dan periksa konflik periode saat rekonsiliasi. Aktivasi keluarga lama memproses anak dan pendamping tanpa provisioning ulang. Pastikan penolakan membatalkan transaksi. Lihat [Tahap 0](../../../docs/qa/tahap-0.md).
