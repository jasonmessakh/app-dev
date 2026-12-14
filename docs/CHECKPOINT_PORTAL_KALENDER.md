# Portal Member, Staff dan Admin

**Diperbarui 3 Desember 2026.** Paket ini melanjutkan Tahap 5. Acuan untuk keputusan peran, portal, akun orang tua dan agenda adalah checkpoint ini, [aturan kalender](calendar.md), dan sumber aktif. Checkpoint Tahap 1 sampai 5 serta laporan clone merekam versi sebelumnya.

## Cara menggunakan aplikasi

| Pengguna | Pintu dan kegiatan |
|---|---|
| Calon keluarga | Buka `/` untuk Visi Misi, bantuan dan formulir pendaftaran tanpa akun. Isian individu dan daftar ulang tetap memakai tautan dari petugas. |
| Member | Masuk melalui `/masuk/member`. Home menampilkan layanan yang tersedia. Sebagai pewawancara, buka **Wawancara saya** untuk melihat tugas. Tab Profil menyediakan **Ganti kata sandi**. |
| Staff | Masuk melalui `/masuk/staff`. Susunan Home sama seperti pintu Member. Bagian Staf tersedia untuk profil dengan peran `karyawan`. Pengguna rangkap melihat layanan Member di atas dan pekerjaan Staff di bawah. Kartu **Cuti, Sakit, dan Izin** menggabungkan layanan pribadi dan pintu **Persetujuan tim** untuk pemeriksa yang berhak. |
| Admin BPE | Di HP, masuk melalui pintu Member atau Staff lalu buka **Member → Absensi calon SK** untuk mencatat kehadiran peserta pendaftaran dari semua cabang. Di desktop, gunakan `/masuk/admin` untuk proses Visi Misi, pendaftaran, jadwal, absensi dan daftar ulang. |
| Admin HRD | Di HP, buka **Persetujuan tim** untuk tugas lintas unit. Di desktop, gunakan pintu Admin untuk rekap dan ekspor. Semua angka pribadi di HP tetap menunjuk ke pegawai yang sedang masuk. |
| Super Admin aplikasi | Buka pintu Admin untuk modul lintas bidang, akun/peran dan konfigurasi yang dilindungi. Peran Admin BPE atau Admin HRD hanya memberikan fungsi di bidangnya. |

Home, Kalender, dan Profil memakai navigasi bawah. Semua menu Member dan Staff menggunakan kotak layanan berukuran seragam. Bila pengguna sudah login lalu membuka pintu lain, pilihan **Lanjut sebagai** mempertahankan akun dan memeriksa hak pintu tujuan. Kalender pribadi tersedia di `/kalender`. Kalender desktop berada di `/admin/kalender`. Gunakan layar Admin untuk mengelola modul. Hanya petugas berwenang yang dapat masuk ke ruang kerja tersebut.

**Lingkup absensi dan kalender.** Sesi calon SK mengikuti alur pendaftaran dan dapat muncul sebagai agenda. Absensi anggota SK dimulai oleh pengurus di grup ketika pertemuan berlangsung. Tab Kalender Member dan Staff menampilkan daftar seluruh agenda bulan terpilih, dikelompokkan per tanggal. Kalender desktop menampilkan rincian harian.

## Petunjuk BPE saat menyambut orang tua

1. Periksa nama, email pribadi dan tanggal lahir masing-masing orang tua pada data keluarga sebelum aktivasi. Konfirmasi identitas jika email digunakan lebih dari satu orang atau data akun Staff tidak cocok. Komunikasikan identitas akun secara pribadi.
2. Aktifkan keluarga dari alur daftar ulang di panel SK. Gunakan akun Staff yang sudah cocok untuk menambahkan akses Member pada orang tua tersebut. Peran, sandi dan riwayat kerja pemilik akun tetap mengikuti akun yang sama.
3. Pada pertemuan, jelaskan bahwa pengguna memakai email pribadi dan membuka alamat HTTPS yayasan dengan jalur /masuk/member. BPE dapat menyampaikan petunjuk secara lisan atau membagikannya lewat WhatsApp secara manual. Untuk **akun orang tua baru**, sampaikan alamat portal Member dan format sandi awal **DDMMYYYY**. Anggota memakai email yang terdaftar dan delapan angka tanggal lahirnya, tanpa pemisah. Tanggal 7 Maret ditulis dengan awalan `0703`, disusul empat angka tahun. Orang tua yang sudah punya akun Staff masuk memakai sandi yang telah dipakai selama ini.
4. Minta pemilik akun baru melakukan login pertama dan mengganti sandinya pada pertemuan sambutan. Aplikasi meminta sandi awal serta sandi pribadi baru, lalu meminta masuk kembali. BPE cukup membagikan alamat portal dan aturan umum, sehingga tanggal lahir atau sandi individu tidak perlu diumumkan di grup.
5. Bila sistem mengajukan konflik identitas, periksa data yang ditunjukkan pada pendaftaran dengan pemilik dan hubungi pengelola akun bila diperlukan. Hindari membuat akun kedua atau mengatur ulang sandi Staff untuk memecahkan konflik.

## Cara memperbarui instalasi Docker lokal

Ekstrak paket di direktori baru. Gunakan Docker context, nama project Compose, layanan, volume dan konfigurasi privat yang sudah dipakai instalasi lama. Perintah berikut memakai shell Bash dan Compose standar. Untuk instalasi lab, gunakan opsi `-f`, `--env-file` dan `-p` yang sama dengan instalasi lab. Misalnya, jika project memang bernama `eunike-lab-01`, ganti definisi fungsi di bawah menjadi `dc() { docker compose -p eunike-lab-01 --env-file .env.eunike-lab-01 -f docker-compose.lab.yml "$@"; }` dan uji port 3004. File env yang dipakai berasal dari instalasi lab lama. Pada lab baru salin `.env.eunike-lab-01.example` dan isi sendiri nilai yang dibutuhkan. Host `localhost` menunjuk komputer yang membuka tautan. Untuk pertemuan orang tua, siapkan alamat HTTPS aplikasi yang dapat dibuka dari HP anggota, dengan jalur /masuk/member. Pastikan dari perangkat peserta bahwa layar login bisa dibuka dan sesi dapat digunakan. Compose bawaan mengikat port web ke loopback pada komputer Docker.

1. Identifikasi layanan dan siapkan cadangan terverifikasi untuk database serta berkas lampiran mengikuti [panduan pembaruan Docker](RUNBOOK_INTEGRASI_HR.md). Simpan konfigurasi privat di luar paket source. Gunakan cadangan dari database dan volume yang sama dengan project yang hendak diperbarui.
2. Dari direktori baru, gunakan perintah Compose dengan opsi untuk instalasi yang sudah ada. Contoh berikut untuk instalasi standar menggunakan project `eunike-clean`.

   ```sh
   dc() { docker compose -p eunike-clean "$@"; }
   dc ps -a
   dc build migrate web
   dc up -d db
   dc run --rm migrate npm run db:check
   ```

3. Saat cadangan sudah tersedia dan pemakai selesai menulis data, hentikan layanan web untuk jendela pembaruan. Terapkan rilis dalam database yang sama. Jalankan setiap perintah setelah langkah sebelumnya sukses.

   ```sh
   dc stop web
   dc run --rm migrate npm run db:deploy
   dc run --rm migrate npm run db:import:groups -- --check
   dc run --rm migrate npm run db:import:groups
   dc up -d --no-deps web
   dc ps -a
   ```

4. Di instalasi standar, coba `http://localhost:3003/masuk/member`, `/masuk/staff`, serta `/masuk/admin`. Gunakan akun uji dengan serta tanpa penugasan rangkap. Uji login orang tua, kerja BPE dan kalender sesuai [skenario penerimaan](qa/portal-kalender.md). Untuk memulihkan rilis, gunakan cadangan, tag image, serta prosedur verifikasi pada panduan Docker. Pengembalian database lama memerlukan persetujuan pemilik karena akan memengaruhi transaksi setelah cadangan.

## Menambah modul terjadwal

Ikuti [kontrak kalender](calendar.md) dan [template modul](../templates/module.md). Setiap modul yang memiliki jadwal mendefinisikan sumber, ID stabil, waktu dan zona waktu, status, peserta/pemilik, serta aturan visibilitas. Uji perubahan tanggal, peserta, pengajar, pembatalan dan akses langsung menggunakan data sintetis sebelum menandai modul selesai.

## Perubahan teknis utama

| Bagian | Titik masuk source |
|---|---|
| Portal dan kontrol akses | `src/app/masuk/[portal]/`, `src/lib/auth.ts`, `src/lib/portal-roles.ts`, `src/app/(staff)/login/` dan `src/components/staff-shell.tsx`. |
| Katalog peran | `drizzle/0001_admin_role_groups.sql` memperbarui label dan kelompok untuk kode `admin_bpe` dan `hrd`. Penugasan profil lama tetap berlaku. |
| Tampilan HP | `src/components/mobile-shell.tsx`, `src/app/portal/`, `src/app/profil/`, `src/app/password/` dan `src/app/(staff)/staf/absensi/`. |
| Admin HRD | `src/app/hr/(portal)/approval/` menampilkan antrean keputusan pada HP. `src/app/admin/hrd/` menyediakan laporan, antrean dan rincian desktop. |
| Kalender | `src/calendar/`, `src/app/kalender/`, `src/app/admin/kalender/` serta `src/components/upcoming-agenda.tsx`. Sumber dan lingkup datanya di [panduan kalender](calendar.md). |
| Identitas orang tua | Aktivasi atau rekonsiliasi daftar ulang melalui `src/lib/sk-activation.ts` dan aksi admin di `src/app/admin/daftar-ulang/`. Detail kondisi konflik, data lama dan bukti uji pada [modul aktivasi](modules/aktivasi.md). |

## Pemeriksaan

[Daftar UAT dan status verifikasi rilis](qa/portal-kalender.md). Hasil uji dari checkpoint sebelumnya hanya berlaku pada snapshot yang disebut dalam checkpoint tersebut.
