# Rilis Beranda, Profil dan Direktori Keluarga

Sumber pembanding adalah `Eunike-Admin-2026-12-10-Revisi.zip`. Rilis ini memakai skema PostgreSQL yang sama. Pembaruan dapat dijalankan dengan alur pemasangan dan pencadangan yang ada di [runbook](../operations/runbook.md). Versi Sharp yang telah dipakai Next.js dikunci sebagai dependensi langsung untuk memproses foto di server.

## Beranda dan navigasi

Rujukan visual adalah halaman **00 · Referensi**, frame **03 · Beranda Eunike — Purple Lavender Theme** pada desain EunikeApp dan gambar yang diberikan pemilik. Beranda menampilkan logo, sapaan, tanggal WIB, agenda dari [layanan kalender](../calendar.md), lalu pintasan sesuai tugas akun. Label bagian mengikuti desain: **Member** dan **Staf**. Bagian Staf memerlukan `karyawan` pada peran profil. Akun dengan kedua penugasan melihat kedua bagian. Navigasi bawah **Beranda**, **Kalender**, **Profil** berasal dari `src/components/mobile-shell.tsx`; tab aktif mengikuti halaman. Desain kartu dan motif sapaan berada di `src/app/portal/`. Ilustrasi disimpan secara lokal dalam `public/brand/portal/`.

| Bagian | Pintasan | Perilaku |
|---|---|---|
| Member | Kehadiran | Pengurus aktif masuk ke absensi anggota grup yang menjadi tugasnya. Anggota lain mendapat pemberitahuan tentang ketersediaan kehadiran pribadi. |
| Member | Wawancara | Pewawancara membuka daftar penugasan yang sudah ada. |
| Member | Materi Kelas, Pengumuman, Tugas, Laporan Absen, Parent Control | Tampilkan pemberitahuan di Beranda. Laporan Absen merujuk pada riwayat pribadi. |
| Staf | Cuti | Pegawai dengan izin HR membuka layanan Cuti, Sakit, dan Izin. Jumlah keputusan menunggu tampil bagi pemeriksa yang memiliki tugas. |
| Staf | Penilaian, Tugas, Kehadiran | Tampilkan pemberitahuan. Kehadiran di bagian Staf merujuk pada presensi kerja pegawai. |
| Member (BPE) | Absensi calon SK | Membuka `/staf/absensi` untuk mencatat kehadiran calon SK. Administrasi SK di desktop dan laporan semester tetap berada pada ruang Admin. |

Ketika mengaktifkan modul baru, tentukan pengguna yang boleh membuka rutenya, pasang tautan pada pintasan di `src/app/portal/page.tsx`, pertahankan validasi sesi dan peran pada tujuan, lalu perbarui tabel ini dan [peta modul](../../PETA_MODUL_EUNIKE.md). Uji akun yang mempunyai beberapa tugas, akun tanpa izin dan perilaku menu melalui sentuhan atau keyboard.

## Profil pribadi dan direktori

[Profil mandiri](../modules/profil.md) berisi biodata, foto dan akses ke ganti kata sandi. Server mengambil identitas dari sesi ketika menyimpan. Email, kode anggota, nomor VA dan peran merupakan data yang dikelola administrator. Alamat pribadi melekat pada profil sedangkan alamat keluarga melekat pada keluarga. Uji dengan dua pengguna, dua sesi pada pengguna yang sama, konflik pembaruan, dan profil yang belum ditautkan.

[Direktori keluarga](../modules/keluarga.md) dapat dibuka oleh Super Admin dari kartu pada **Pilih Modul**. Detail keluarga menampilkan alamat, tanggal pernikahan, serta nama, peran dan tanggal lahir tiap anggota. Detail anggota mencantumkan seluruh 37 kolom profil dan grupnya. Saat skema profil berkembang, periksa proyeksi dan pengelompokan kolom pada direktori serta kebijakan edit mandiri secara terpisah.

## Mengembangkan daftar Admin

Gunakan kontrol dan urutan dalam [panduan desain dan navigasi](../ui-ux/design-and-navigation.md). Klik judul kolom untuk beralih antara urutan menaik dan menurun. Pada daftar kartu, gunakan pilihan **Urutkan**. Pengurutan bekerja pada baris hasil filter. Kolom bulan atau pertemuan pada matriks tetap kronologis. Isi formulir, tindakan, dan posisi pertanyaan yang ditetapkan operator mempunyai fungsi tersendiri.

## Pemeriksaan rilis

Gunakan `npm run check:local`, `npm run build`, `npm run test:profile:db`, `npm run test:profile:ui`, `npm run test:family:db`, `npm run test:family:ui`, `npm run test:admin:ui`, `npm run test:sk:decision` dan `npm run test:portal:hr-ui`. Untuk suite PostgreSQL dan browser, gunakan data sintetis serta basis uji terisolasi sesuai [strategi QA](strategy.md).

### Hasil aktual pada paket ini

Build produksi Next.js 15.5.29, pemeriksaan TypeScript, dan 106 hasil tes repositori lulus. Angka berikut mengikuti pelaporan Node, termasuk subtes, dan setiap suite dihitung sekali.

| Cakupan | Hasil |
|---|---|
| Pemeriksaan lokal | 42 lulus. Dua CSV, tiga laporan anggota, 13 HR, tiga Excel, 19 portal dan dua pengurutan. |
| Sinkronisasi panduan | Lima lulus. Indeks mencakup 210 berkas kode. Kontrak mencatat dua path HTTP dan 44 aksi server. |
| Integrasi PostgreSQL 17.10 | 45 lulus. HR 24, SK lima, kalender satu, grup tujuh, impor satu, direktori keluarga empat, absensi/laporan anggota dua, dan profil satu. |
| Data demo | Tiga lulus pada basis data terpisah. Seed dan pemeriksaan berhasil diulang. |
| Browser Chromium 158 pada server standalone | 11 lulus. Profil satu, Beranda/HR satu, keluarga satu, Admin satu, keputusan/pengurutan SK enam termasuk subtes, serta aktivasi SK satu. |

Dua pemeriksaan browser tambahan berhasil. Foto PNG yang diunggah melalui profil Member tersimpan sebagai WebP, dapat dibaca melalui pintu Staf pada akun yang sama, lalu dapat dihapus. Di desktop, pengurutan total cuti per departemen dan audit bekerja dua arah dengan filter yang dipertahankan. Pengujian menggunakan data sintetis, termasuk lebih dari 500 pendaftaran untuk memeriksa urutan sebelum batas hasil. Verifikasi skema mencakup 62 tabel, 514 kolom dan 80 foreign key. Simulasi dan penerapan migrasi ulang berhasil di basis uji.

Untuk penerimaan yayasan, gunakan [panduan dan matriks UAT](../dokumentasi-yayasan/README.md). Verifikasi di sini mencakup server standalone lokal. Pengoperasian image Docker dengan data dan konfigurasi instalasi tujuan serta UAT operator belum dilakukan.
