# Panduan demo Eunike 2027

Gunakan salinan aplikasi dan basis data latihan. Data keluarga, nama petugas, kegiatan dan pengajuan dalam skenario berikut adalah fiktif. Akun latihan memakai domain `demo.eunike.test`.

## Menjalankan demo dengan Docker

Siapkan Node 24 dan Docker dengan Compose. Dari folder yang memuat `package.json`, jalankan satu perintah berikut.

```sh
npm run demo:lab
```

Build pertama memerlukan internet untuk mengambil image dan dependensi. Saat perintah selesai, buka [login lokal](http://localhost:3004/login). Peluncur menyiapkan database, mengimpor katalog grup, memasang skenario latihan dan menjalankan web dalam proyek Compose `eunike-testing-2027`. Simpan berkas lokal `.env.testing-2027` yang berisi kredensial acak untuk layanan demo. Gunakan perintah yang sama untuk memulai kembali.

## Memasang langsung dengan PostgreSQL lokal

Siapkan Node 24 dan PostgreSQL 17. Buat basis data latihan kosong dengan nama berakhiran `_demo` atau `_test`. Tetapkan `DATABASE_URL` ke basis data tersebut pada shell yang menjalankan perintah. Untuk koneksi PostgreSQL tanpa sandi, siapkan sandi acak privat 12 sampai 256 karakter dalam `EUNIKE_DEMO_PASSWORD` pada lingkungan seed, tes, dan proses web. Atur `APP_URL` sesuai alamat web lokal. Untuk latihan unggah berkas, siapkan direktori `HR_PROOF_DIR` dan `UPLOAD_DIR` yang dapat ditulis aplikasi. Rincian ada di [runbook operasi](operations/runbook.md).

```sh
npm ci --legacy-peer-deps
npm run db:deploy
npm run db:import:groups
npm run db:demo
npm run test:demo
npm run dev
```

Jalankan `test:demo` segera setelah pemasangan. Tes membandingkan akun, sandi awal, bukti absensi, transaksi, dan saldo dengan kondisi latihan sebelum operator mengubah data. Untuk sesi baru yang membutuhkan keadaan semula, sediakan basis data latihan baru.

## Akun dan pintu masuk

Pemasangan demo baru memakai sandi awal khusus basis latihan. Operator yang menjalankan Docker dapat melihatnya di terminal lokal pribadi dengan perintah berikut.

```sh
docker compose --project-name eunike-testing-2027 --env-file .env.testing-2027 -f docker-compose.lab.yml run --rm --no-deps migrate node --import tsx -e "process.stdout.write(require('./src/db/demo/fixtures.ts').getDemoInitialPassword() + '\n')"
```

Untuk instalasi langsung, jalankan perintah berikut dari direktori proyek pada terminal lokal pribadi dengan lingkungan yang sama seperti saat seed.

```sh
node --import tsx -e "process.stdout.write(require('./src/db/demo/fixtures.ts').getDemoInitialPassword() + '\n')"
```

Jika `EUNIKE_DEMO_PASSWORD` tersedia, aplikasi memakai nilai tersebut. Untuk DB latihan dengan koneksi bersandi, aplikasi dapat menurunkan sandi latihan dari rahasia koneksi dan nama DB. Gunakan konfigurasi yang sama pada seed, aplikasi dan uji. Simpan hasil hanya pada pengelola sandi operator. Akun demo yang sudah dibuat tetap memakai sandi tersimpan, termasuk setelah pergantian rahasia koneksi.

Aplikasi meminta sandi pribadi baru saat login pertama. Gunakan 12 sampai 256 karakter untuk sandi baru dan masuk kembali. Nama login pada tabel harus diikuti `@demo.eunike.test`. Contoh alamat lengkap adalah `nara@demo.eunike.test`.

| Nama login | Pintu masuk | Tugas yang dapat dicoba |
|---|---|---|
| admin.demo | Admin | Buka direktori keluarga, akun, penugasan grup dan pengaturan cuti. |
| tia | Admin atau Staff | Bandingkan pendaftaran, wawancara dan absensi calon SK. Gunakan pintu Staff untuk riwayat pribadi HR. |
| nara | Admin atau Staff | Lihat laporan 2027 pada Ruang Admin HRD atau buka antrean keputusan. |
| daniel | Staff | Periksa pengajuan anggota tim SK sebagai Atasan 1. |
| sinta | Staff | Periksa pengajuan tim Eureka dan RSK sebagai Atasan 1. |
| mira | Staff | Periksa pengajuan bawahan langsung. Penugasan Atasan 2 juga tercatat pada profil. |
| bayu | Staff | Periksa jadwal wawancara SK serta riwayat pribadi HR. |
| livia, rio, elsa, dimas | Staff | Pilih salah satu akun pegawai untuk menguji riwayat atau pratinjau pengajuan. |
| keluarga01.ayah hingga keluarga10.ayah | Member | Masuk sebagai salah satu ayah, misalnya `keluarga01.ayah@demo.eunike.test`. |
| keluarga01.ibu hingga keluarga10.ibu | Member | Masuk sebagai salah satu ibu, misalnya `keluarga02.ibu@demo.eunike.test`. |

Alamat masuk ialah `/masuk/admin`, `/masuk/staff` dan `/masuk/member`. Paket menyediakan 31 akun, terdiri dari satu Super Admin, sepuluh pegawai, dan dua puluh orang tua. Sepuluh anak memiliki profil untuk direktori dan keanggotaan sesuai penempatan. Jika BPE menyelesaikan aktivasi untuk kasus SK nomor 09 atau 10, akun orang tua yang baru dibuat oleh latihan memakai sandi awal yang sama. Alamatnya mengikuti formulir, misalnya `sk10.ayah@demo.eunike.test` dan `sk10.ibu@demo.eunike.test`.

## Urutan presentasi

1. Masuk sebagai **Tia**. Buka **Pendaftaran SK**. Telusuri kasus yang masih menunggu formulir, sudah dijadwalkan untuk wawancara, ditolak, serta diterima dan sedang daftar ulang. Di Beranda HP, BPE membuka **Absensi calon SK** dari bagian **Member**. Absensi calon SK mencatat kehadiran pasangan dalam satu pendaftaran.
2. Masuk sebagai **admin.demo**. Buka **Direktori Keluarga**, pilih satu keluarga, lalu telusuri profil orang tua dan anak. Di **Manajemen Grup**, periksa penugasan pengurus per grup.
3. Masuk sebagai salah satu pengurus pada tabel melalui pintu **Member**. Pilih **Absensi anggota** untuk membuka sesi yang sudah memiliki daftar peserta. Gunakan akun anggota biasa, misalnya `keluarga10.ibu`, untuk membandingkan pintasan. Bagian Staf memerlukan peran Karyawan HR. Tag kalender Kepegawaian hanya tersedia bagi akun dengan peran operasional HR.

| Nama login pengurus | Grup latihan |
|---|---|
| keluarga01.ayah | SK Yusuf |
| keluarga02.ibu | SK Yakub |
| keluarga03.ibu | KBK 1 KG |
| keluarga04.ayah | KBK 1 Athalia |
| keluarga05.ibu | Turra Ortu Adulting |

4. Dengan akun **Tia**, buka **Absensi Anggota SK** di Admin. Pilih grup dan semester **2027-S1**, lalu tampilkan dan ekspor Excel. Lima grup berisi total sepuluh sesi dan lima puluh baris kehadiran. Pada 23 Januari 2027, Turra Ortu Adulting memiliki satu pertemuan tambahan di luar perhitungan persentase. Pada tanggal yang sama, KBK 1 Athalia memiliki dua peserta yang belum dicatat. Coba selesaikan keduanya dengan akun keluarga04.ayah, muat ulang laporan dan bandingkan persentase serta statusnya.
5. Masuk sebagai **Nara**. Buka **Ruang Admin HRD**, pilih **2027**, lalu tampilkan rekap atau buka `/admin/hrd?year=2027`. Bandingkan satu unit pada layar dan hasil Excel. Gunakan antrean untuk membuka permohonan yang belum diputus. Pada kondisi awal dan filter semua unit, rekap menampilkan **9 hari cuti, 8 hari sakit dan 6 hari izin**. Jumlah tersebut mencakup status disetujui dan menunggu pembatalan. Pada akun Rio, periksa perpindahan dari EUREKA ke EUNIKE pada 1 Juli 2027. Hari izin atau sakit sebelum dan sesudah pindah masuk ke unit yang berlaku pada tanggal masing-masing transaksi.
6. Masuk sebagai **Dimas** melalui pintu Staff. Buka **Cuti** untuk melihat contoh pegawai tanpa riwayat pengajuan. Bandingkan dengan akun pegawai lain yang memiliki riwayat. Untuk contoh pengajuan baru, pilih jenis latihan yang aktif, tanggal kerja dan lihat pratinjau sebelum mengirim. Pada data baru, lihat izin Bayu 4 jam tanggal 5 Mei dan izin Nara 2 jam tanggal 20 Oktober. Masing-masing mencatat 1 di laporan dan potongan saldo 0. Untuk izin lintas jenis di tanggal yang sudah memiliki izin aktif, pengajuan kedua ditolak. Perhatikan tahun efektif saldo dan tanggal server saat mencoba simulasi dari tahun berbeda.

Tiga puluh permohonan terbagi rata menjadi sepuluh cuti, sepuluh sakit, dan sepuluh izin. Per kategori, lima disetujui. Lima lainnya masing-masing berstatus menunggu, ditolak, ditarik, menunggu pembatalan, atau dibatalkan. Saldo latihan per pegawai berasal dari alokasi awal 12 hari bebas dan 2 hari wajib pada 2027. Koordinator HR dapat membandingkan saldo tersedia, dipesan dan terpakai sesuai transaksi. Angka ini adalah asumsi skenario latihan. Di **Pengaturan cuti → Kalender kerja**, tahun 2027 berisi sepuluh contoh hari tutup fasilitas internal yang dapat digunakan untuk mencoba pratinjau hari efektif.

Lihat [panduan cuti](modules/cuti.md), [panduan absensi anggota](modules/absensi-anggota.md) dan [panduan Manajemen Grup](modules/group.md) untuk definisi peran, status dan perhitungan.

Pada basis demo sebelumnya, migrasi mempertahankan durasi permohonan yang telah dibuat. Super Admin dapat mengaktifkan 2 atau 4 jam melalui Jenis Pengajuan. Contoh Bayu dan Nara dengan pilihan durasi berjam-jam di panduan ini mengikuti pemasangan paket demo pada basis baru.

## Menguji Pendaftaran Anak

Pilih pasangan akun Member dari satu keluarga sintetis yang sudah mempunyai login. Selesaikan penggantian sandi awal, buka dua sesi browser terpisah dan gunakan periode uji yang belum dipakai keluarga itu. Ikuti [skenario Tahap 0](qa/tahap-0.md). Latihan lama nomor 10 menguji pencocokan keluarga yang belum mempunyai login, sehingga sesi portal diuji menggunakan keluarga dengan akun aktif. Paket ini tidak mengubah jumlah akun atau menyiapkan data staging.
