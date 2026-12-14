# Kalender Eunike

## Halaman dan sumber jadwal

Kalender HP di `/kalender`, kalender desktop di `/admin/kalender`, dan Agenda Berikutnya di beranda mengambil data dari layanan `src/calendar/events.ts`. Layanan membaca sumber operasional setiap kali halaman dirender. Akun harus aktif dan telah menyelesaikan penggantian sandi awal. Kedua portal menggunakan tanggal Asia/Jakarta, minggu dimulai pada hari Senin dan rentang kueri memakai batas akhir eksklusif. Parameter URL `bulan`, `hari` dan `modul` mengatur tampilan. Server menetapkan cakupan data dari sesi.

| Sumber | Kapan masuk kalender | Cakupan dan tampilan |
| --- | --- | --- |
| Wawancara calon SK | `interview_schedule` berstatus terjadwal atau selesai dan waktunya berada dalam rentang yang dibuka. Jadwal batal hilang dari kalender. | Pewawancara melihat jadwal yang ditugaskan ke akun pribadinya. Di desktop, Admin BPE dan Super Admin melihat seluruh cabang. Tautan menuju detail wawancara pribadi atau pengelolaan pendaftaran sesuai portal. |
| Pertemuan atau absensi pendaftaran calon SK | Satu agenda per `attendance_session.id`. Penandaan hadir tiap peserta mengubah `attendance_record` saja. Penghapusan sesi menghapus agendanya dari hasil berikutnya. | Admin BPE mendapat daftar hadir seluruh cabang di HP dan panel SK di desktop. Super Admin dapat meninjau sesi di desktop. |
| Cuti, izin dan sakit | `hr_request_day` memberi tanggal efektif, termasuk pengajuan setengah hari. Kalender mengikuti laporan HR dengan status APPROVED dan CANCEL_REQUESTED hingga pembatalan disetujui. | Pada HP, pegawai melihat jenis izin sendiri. Atasan dengan peran aktif melihat nama dan status **Tidak tersedia** untuk anggota tim yang melapor langsung kepadanya menurut `hr_reporting_line`. Pada desktop, Admin HRD melihat jenis dan waktu ketidakhadiran seluruh pegawai. Super Admin memperoleh cakupan lintas modul dengan status **Tidak tersedia** untuk pegawai lain kecuali juga memiliki peran HRD. Alasan pribadi, bukti sakit dan catatan keputusan tinggal di modul asal. |

Pada kalender HP, legenda **SK** tampil untuk anggota, anak, pengurus grup, pewawancara atau BPE. Legenda **Kepegawaian** tampil untuk profil dengan peran karyawan, atasan 1, atasan 2 atau HRD. Akun rangkap melihat kedua penanda meskipun bulan pilihan masih kosong. Hak baca atas wawancara, sesi BPE dan ketidakhadiran mengikuti tabel di atas. Untuk izin per jam, detail kalender menampilkan **2 jam** atau **4 jam**.

Filter SK dan Kepegawaian tersedia ketika pengguna desktop berhak atas kedua modul. Agenda Berikutnya menampilkan tiga agenda pertama selama 31 hari kalender termasuk hari ini. Ketika pengajuan meliputi beberapa hari, tanggal efektif berikutnya mewakili pengajuan itu di Home. Kalender bulanan tetap menandai setiap hari efektif. Satu agenda tidak digandakan bila seseorang memiliki beberapa peran.

Pada kalender HP, bagian **Agenda [bulan dan tahun]** menampilkan seluruh agenda yang dapat dilihat akun selama bulan yang dipilih. Agenda dikelompokkan per tanggal WIB dan ditampilkan berurutan dari pagi hingga malam, dengan agenda tanpa jam di awal tanggal itu. Memilih tanggal menjadi pintasan ke kelompok tanggal tersebut. Kalender Admin menampilkan rincian tanggal yang dipilih.

Perubahan tersedia pada pembacaan berikutnya setelah transaksi modul selesai. Halaman kalender dan beranda yang tetap terbuka meminta data baru setiap 60 detik ketika terlihat dan ketika pengguna kembali ke tab. Sesi yang telah berakhir perlu masuk kembali. Halaman privat memerlukan koneksi ke aplikasi.

## Ketentuan untuk pengembang modul berjadwal

1. Tetapkan tabel atau layanan pemilik jadwal, kunci stabil dan peserta yang berhak. Dokumentasikan pemilik, pengajar, kelas, peserta dan pengelola cabang bila berlaku. Jadwal wajib tersedia dari modul asal melalui penyesuai di layanan kalender bersama. Hindari pembuatan ulang entri kalender oleh petugas.
2. Kembalikan satu ID stabil per jenis sumber dan ID jadwal. Isian minimum ialah modul, tanggal lokal, jam atau keterangan sepanjang hari, judul dan rincian yang diizinkan. Untuk rentang dengan hari efektif terpisah, gunakan ID agenda yang sama pada tiap tanggal efektif. Laporkan kelas, pengajar dan lokasi hanya kepada pengguna yang berhak. Tautan detail harus menguji aksesnya sendiri.
3. Tentukan status yang muncul, efek pembatalan, penggantian tugas dan perubahan peserta. Terapkan pembatasan pemilik dan peserta dalam kueri server. Hindari pengiriman data lintas peran ke browser untuk disembunyikan melalui tampilan.
4. Hubungkan sumber baru pada layanan agregasi beserta filter yang sesuai untuk portal terkait. Home membaca sumber yang sama dengan kalender HP. Portal Admin membaca sumber yang sama dalam cakupan tugas administrasinya. Tambahkan pengujian integrasi yang membuat, memindah, membatalkan dan mengalihkan jadwal serta mencoba membacanya dengan peran berbeda.
5. Sertakan panduan modul pemilik jadwal, [panduan modul Kalender](modules/kalender.md), peta modul, matriks akses, dokumentasi navigasi dan tabel sumber pada halaman ini dalam peninjauan perubahan. Perbarui setiap panduan yang perilakunya berubah. Catat hasil pengujian serta cara meningkatkan instalasi yang sudah memiliki data.

Absensi anggota SK berbasis sesi spontan. Pengurus memulai sesi langsung dari grup sehingga pencatatan kehadiran anggota tidak menghasilkan agenda terjadwal.

## Verifikasi

Gunakan basis data sintetis berakhiran `_test` dengan skema dan master dari `npm run db:deploy`. Jalankan `npm run test:calendar:db` terhadap database uji khusus. Skrip menjalankan `tests/calendar/calendar.integration.ts`. Uji ini mencakup batas hari WIB, Februari, anggota, pewawancara, data pegawai sendiri, privasi atasan langsung, BPE, HRD, Super Admin, akun wajib ganti sandi, rentang cuti, perubahan penugasan, penjadwalan ulang dan pembatalan.

Beranda menampilkan **Agenda Berikutnya** sebelum pintasan Member dan Staf. Tautan **Lihat kalender** membuka kalender pribadi. [Panduan Beranda](qa/portal-profil-direktori.md).

## Koreksi izin per jam

Koreksi memperbarui jenis dan durasi pada permohonan yang sudah disetujui dengan ID serta tanggal kejadian yang sama. Kalender yang menampilkan peristiwa permohonan tersebut mengikuti data efektif tanpa membuat peristiwa baru pada tanggal koreksi atau saat jatah tahunan melunasi kekurangan. Cakupan data pada kalender tetap mengikuti sesi dan hak akses. [Sumber keputusan dan contoh tanggal](qa/koreksi-izin-atasan.md).

## Sesi keluarga dan perubahan tipe grup

Sesi absensi anggota tetap dibuat saat pertemuan berlangsung. Penambahan orang tua, guru atau satu kunjungan tamu hanya mengubah catatan absensi. Kalender tidak menerbitkan agenda dari peserta tersebut. Uji jumlah dan cakupan agenda sebelum dan sesudah membuka sesi keluarga, serta saat grup berganti tipe.

## Kalender pertemuan BOR dan QR

Sumber `sk_meeting` memberi satu agenda per pertemuan induk pada tanggal kegiatannya. Jumlah sesi grup atau baris peserta tidak menggandakan agenda. QR menampilkan jam buka WIB. Peserta terdaftar yang relasi sumbernya masih aktif dapat melihat agenda pribadi. BOR juga terlihat oleh petugas kelas yang masih memenuhi tugasnya, dan QR oleh pengurus grup target. Super Admin dapat melihat agenda pertemuan dalam konteks Admin. Akses agenda peserta tidak memberikan hak mengubah daftar BOR atau melihat kode Admin. Pertemuan yang dibatalkan dikeluarkan dari kalender. Sesi spontan grup biasa tetap mengikuti alur tanpa agenda. [Kelas BOR](modules/event-bor.md) · [QR massal](modules/pertemuan-qr.md).
