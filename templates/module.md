# {{module}}

**Status awal** PROPOSED. Bukti implementasi berstatus UNKNOWN sampai penelusuran sumber selesai.

## Tujuan dan kriteria penerimaan

Isi kebutuhan, pengguna dan keluaran yang bisa diamati. Tautkan dokumen ini dari PETA_MODUL_EUNIKE.md. Saat kode tersedia, daftarkan jalur pemilik pada scripts/module-docs.json. Setiap perubahan perilaku harus memperbarui bagian panduan yang dipengaruhi dalam revisi yang sama.

## Kemampuan yang sudah tersedia

| Fitur atau aturan | Status implementasi | Berkas/simbol dan bukti eksekusi |
|---|---|---|
| Diisi setelah penelusuran | UNKNOWN | Belum diperiksa |

## Alur dan batas kewenangan

Dokumentasikan pintu masuk, aktor, guard, pembatasan objek, status sebelum/sesudah, mutasi serta respons jika input ditolak atau diulang.

## Data, antarmuka dan integrasi

Catat tabel, kolom ID, FK fisik, relasi logis, rute/aksi, modul terkait, pengelola data, kontrak keluar/masuk serta migrasi yang terpengaruh. Tuliskan alasan bila suatu kategori tidak berlaku.

## UI dan operasi

Untuk modul dengan halaman admin, rujuk [pedoman UI/UX Admin](../docs/ui-ux/Pedoman_UI_UX_Admin.md) dan catat pola daftar, detail, pengaturan atau laporan yang dipakai. Tulis langkah penggunaan melalui pintu yang sesuai. Jelaskan informasi yang terlihat sesuai peran, tampilan kosong atau galat serta perbedaan HP dan desktop bila berlaku. Catat konfigurasi, penyimpanan, logging, pemulihan dan dependensi layanan bila relevan.

## Verifikasi dan batasan

Catat perintah, kasus positif dan negatif, lingkungan, hasil aktual, batasan, risiko dan pekerjaan yang menunggu keputusan. Tautkan ke checkpoint dan changelog setelah ada perubahan.

## Integrasi kalender untuk modul terjadwal

Tentukan apakah modul membuat jadwal. Bila ya, catat tabel/layanan pemilik, ID kejadian yang stabil, tanggal atau waktu WIB, durasi, status yang ditampilkan, pembatalan, peserta, pengajar/penanggung jawab, calon tautan rincian dan aturan akses pribadi/administratif. Daftarkan sumber itu ke pembaca kalender bersama. Satu jadwal menghasilkan satu acara walaupun banyak peserta atau pemegang akun berperan rangkap. Untuk sebuah kelas, pencatatan absensi tiap peserta tetap berada di modul pemilik.

Sebelum penerimaan, uji membuat, menjadwal ulang, mengganti peserta/pengajar, membatalkan, melintasi batas bulan, dan mencoba akses dari peran yang tidak berwenang. Cocokkan agenda Home, kalender pribadi dan kalender Admin dengan sumber asal sesudah dibaca ulang. Perbarui dokumen modul dan [kontrak kalender](../docs/calendar.md). Bila modul tidak memiliki waktu pelaksanaan, tuliskan alasan integrasi tidak berlaku.
