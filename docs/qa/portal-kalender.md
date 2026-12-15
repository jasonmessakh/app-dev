# Penerimaan portal dan kalender

Gunakan data keluarga, pegawai dan jadwal sintetis di database uji. Tabel ini adalah skenario UAT yang membuktikan alur dari sisi pengguna.

| Skenario | Hasil yang diperiksa |
|---|---|
| Masuk sebagai Member melalui pintu Member, lalu sebagai pengguna rangkap melalui pintu Staff | Urutan Home Member di atas Staff. Tugas wawancara dan pintasan BPE **Absensi calon SK** ada di bagian Member. Profil dengan peran `karyawan` memperoleh bagian Staf. Navigasi bawah membuka Home, Kalender, Profil. Pengguna hanya mendapat layanan yang menjadi tugasnya. |
| Member membuka URL desktop Admin. Admin HRD mencoba membuka pendaftaran SK. BPE mencoba membuka pengaturan akun | Periksa penolakan pada server untuk tiap pelaku yang tidak berwenang, termasuk saat memakai URL langsung. |
| Admin BPE mencatat kehadiran dari HP di dua cabang SK | Kedua sesi tersedia. Setelah disimpan, data hadir yang sama muncul di desktop. Perubahan satu pasangan tidak mengubah pasangan lain. |
| Pewawancara, atasan, BPE, HRD dan Super Admin membuka kalender | Jadwal cocok dengan lingkup peran dan konteks. Akun yang merangkap peran melihat satu entri per kejadian. Atasan melihat ketidakhadiran tim tanpa catatan pribadi pegawai. |
| Ubah/batalkan jadwal, ganti pewawancara, setujui/batalkan cuti dan segarkan kedua kalender | Jadwal mengikuti perubahan di modul asal. Periksa hari lintas bulan, pergantian tahun dan jam WIB. Pewawancara lama kehilangan jadwal yang telah dialihkan. |
| Aktifkan keluarga dengan orang tua baru, lalu coba login pertama | Email individu menjadi identitas akun. Sandi awal berasal dari tanggal lahir orang tersebut dalam format MM-DD-YYYY. Selesaikan pergantian sandi sebelum membuka data pribadi. |
| Aktifkan orang tua yang memiliki akun Staff dan identitas yang cocok | ID akun dan profil konsisten, izin Staff dan sandi lama berfungsi. Akses Member bertambah. Aplikasi tidak mengganti sandinya dengan tanggal lahir. |
| Aktivasi diulang, diminta serentak, atau dua orang memakai email sama | Keberhasilan tidak membuat akun tambahan. Konflik identitas perlu ditangani dan tidak memberikan akses ke akun orang lain. |
| Ubah sandi dari tab Profil | Salah sandi lama ditolak. Penggantian yang berhasil mengharuskan masuk ulang. Sesi lain yang sudah aktif ikut berakhir. |
| Pendaftaran publik melalui HP, lalu panel Admin melalui desktop | Formulir publik dan alur tautan tetap dapat dibuka tanpa login, sedangkan sidebar admin tersusun menurut modul dan peran. |

Pengujian runtime dan UAT lokal merupakan dua pemeriksaan terpisah. Catat perangkat, ukuran layar, versi paket serta hasil aktual tanpa email, tanggal lahir, sandi, cookie, atau isi formulir keluarga.

## Portal HR di HP

Skenario berikut diisi penguji pada perangkat dan data sintetis yayasan. Hasil historis rilis sebelumnya tercatat terpisah.

| Skenario | Hasil yang diperiksa |
|---|---|
| Akun rangkap Member dan Staff serta akun tanpa penugasan | Satu kartu HR hanya untuk profil pegawai yang sesuai. Agenda dan layanan SK tetap mengikuti peran. Home, Kalender dan Profil dapat dipakai di lebar 360, 768 dan 1280 piksel, juga melalui keyboard. |
| Dua pegawai, dua Atasan 1, HRD merangkap atasan, Atasan 2 dan Super Admin | Saldo, riwayat, statistik dan kabar selalu milik sesi. Hanya pemeriksa berwenang dapat membuka antrean dan bukti permohonan orang lain. HRD tidak dapat menilai dirinya. Setiap permohonan yang sah dihitung sekali. |
| Riwayat panjang, tugas lama yang masih menunggu, tanpa tugas | Lihat semua mencapai entri lama. Jumlah tugas tetap cocok dengan antrean di atas 500 baris. Badge tersembunyi bila nol. |
| Hak belum terbit, saldo habis, bawaan berlaku, tahun berlalu dan setengah hari | Periksa saldo terhadap buku besar. Cocokkan statistik per kategori dengan hari efektif pada rekap HRD, termasuk cuti wajib dan pembatalan yang belum diputus. |
| Pembatalan sambil pemeriksa memutus | Batalkan saat Menunggu dengan satu tindakan. Cek status Ditarik, saldo dan antrean sesudah pemuatan ulang di kedua sesi. Bila keputusan sudah tersimpan lebih dahulu, sistem menolak versi lama. |
| Kompatibilitas | Buka bookmark formulir, daftar, detail, antrean, tautan lama HRD dengan tahun, serta tautan pemberitahuan. Hanya pemilik atau pemeriksa yang sah dapat membuka rincian. |

## Verifikasi pembaruan HR 3 Desember 2026

Pengujian dilakukan pada paket ini dengan Node 24.22.3, Next.js 15.5.29, PostgreSQL 17.12 lokal dan akun sintetis. Suite database HR dimulai pada database uji baru setelah pemasangan skema rilis asal.

| Pemeriksaan | Hasil aktual |
|---|---|
| Dokumentasi dan tipe | Pemeriksaan dokumen terhadap ZIP asal dan TypeScript lulus. Inventaris mencakup 169 berkas kode, 38 Server Actions dan dua rute HTTP. |
| Unit dan regresi | HR 12 lulus, portal 16 lulus, ekspor Excel HR 3 lulus, ekspor CSV SK 2 lulus. |
| Integrasi PostgreSQL | HR mencatat 22 subuji dan satu pengujian induk lulus. Kalender mencatat satu pengujian lulus. Pemeriksaan meliputi antrean melampaui 500 item, pengecualian pemilik, pembatasan penugasan, versi keputusan, ledger dan hari efektif lintas tahun. |
| Build dan peramban | Build produksi lulus. Satu skenario Chromium 158 membuka aplikasi standalone melalui pintu Member dan Staff, memeriksa izin antrean menggunakan akun berbeda, membuka rincian saldo dengan keyboard, memeriksa navigasi pada lebar 360, 768 dan 1280 piksel, serta menarik permohonan dengan sekali klik. Setelah muat ulang, atasan melihat antrean dan badge yang sudah berubah. |

Uji pada ponsel fisik, penerimaan pengguna yayasan dan deployment ke instalasi operasional masih terbuka. Untuk mengulang rangkaian verifikasi, gunakan [perintah QA](strategy.md).

## Verifikasi paket 1 Desember 2026

| Pemeriksaan eksekusi | Hasil |
|---|---|
| `npm run test:portal` | Lulus 16 kasus penggabungan hak, pemisahan pintu dan pembatasan tujuan. |
| `npm run test:sk:db` | Suite PostgreSQL 17.9 menguji aktivasi orang tua termasuk pemakaian kembali akun lama, keutuhan identitas dan transaksi. Suite absensi memeriksa cakupan sesi/cabang, penolakan baris yang tidak layak dan dua petugas yang mengubah peserta berbeda. |
| `npm run test:calendar:db` | Lulus pada basis data uji PostgreSQL 17.9 untuk agenda dan cakupan peran. Lihat [skenario jadwal](../calendar.md). |
| Peningkatan dari ZIP sumber | Setelah dua kali migrasi pada salinan database demo, jumlah 10 akun serta 17 penugasan profil tetap sama. SQL memperbarui label dan kelompok peran. |
| Uji otomatis dan build | Seluruh 50 pengujian otomatis lulus. Build produksi Next.js selesai dan aplikasi standalone dipakai untuk verifikasi browser. |
| Chromium 140, 390 × 844 | Pengguna Staff rangkap masuk, membuka Home, Kalender, Profil, absensi calon SK, dan agenda yang bersumber dari PostgreSQL. Pengalihan ke kalender Admin dan kembali mempertahankan sesi. |
| Chromium 140, 1280 × 850 | Kalender Admin BPE, Admin HRD dan Super Admin dapat diakses sesuai cakupan. Ruang laporan HRD terbuka. Akses langsung ke administrasi SK ditolak untuk HRD; halaman akun ditolak untuk BPE. |
| Login awal orang tua | Member baru diarahkan ke pergantian sandi dan berhasil masuk kembali dengan sandi pengganti pada pengujian browser. |
| Dokumentasi | Pemeriksaan inventaris halaman/impor, 38 Server Actions, 2 rute HTTP, tautan lokal dan metadata skill lulus. Kamus data, peta relasi dan ERD cocok dengan snapshot migrasi terbaru. |

Pengujian dilakukan pada data sintetis terisolasi. Instalasi Docker, cadangan dan akses dari HP pada jaringan pertemuan tetap perlu diverifikasi oleh operator lokal.

## Pemeriksaan pembaruan dokumentasi 1 Desember 2026

Ke-50 pengujian aplikasi dijalankan ulang pada versi ini. Suite basis data memakai PostgreSQL 17.9 dengan data sintetis. TypeScript, pemeriksaan kontrak API, dan pemeriksaan kamus dari snapshot juga lulus. Empat uji tambahan untuk aturan dokumentasi lulus, termasuk penghapusan kode serta pemetaan modul pada rilis Git dan ZIP.

| Yang diperiksa | Hasil |
|---|---|
| Kelengkapan dokumen program | Lima dokumen Word dan dua Excel berhasil dibuka. Matriks mencatat 41 skenario untuk 26 kebutuhan. Semua skenario masih menunggu pelaksanaan dan keputusan pengguna yayasan. |
| Edisi PDF | Buku panduan 24 halaman memuat daftar isi dan 23 halaman dari lima dokumen Word. Tujuan tautan dan penanda bab diperiksa pada PDF hasil ekspor. |
| Deteksi panduan yang kedaluwarsa | Di salinan uji, mengubah SOP setelah PDF terbit membuat pemeriksaan gagal dan menyebut nama Word terkait. Mengganti isi PDF tanpa menerbitkan ulang juga ditolak. |
| Perubahan pada modul yang berbeda | Simulasi perubahan aktivasi dan sumber kalender dengan hanya mengedit panduan Persembahan ditolak. Pemeriksa menyebut panduan Aktivasi, Kalender serta kontrak sumber kalender. Pemeriksaan lulus setelah ketiga dokumen itu ikut berubah. |
| Isi modul | Panduan yang diselaraskan menguraikan pintu dan hak akses, alur kehadiran calon SK, aktivasi orang tua, dan siapa yang dapat melihat jadwal. Perbedaan isi dibandingkan dengan kode dan alur yang diuji. |

Operator dapat mencoba skenario lokal di [matriks UAT yayasan](../dokumentasi-yayasan/06_Matriks_UAT.xlsx). Gunakan [panduan rilis dokumentasi](../development/documentation-sync.md) untuk memeriksa perubahan modul berikutnya.

## Penerimaan daftar agenda bulanan di HP

1. Masuk sebagai Staff atau Member yang memiliki beberapa agenda pada bulan yang sama, termasuk dua agenda pada satu tanggal. Buka Kalender. Semua agenda yang berhak dilihat akun muncul langsung dalam kelompok tanggal WIB. Agenda tanpa jam tampil sebelum agenda berjam pada hari yang sama.
2. Buka pintasan dari Agenda terdekat dan dari angka tanggal di kalender. Tanggal tujuan muncul di daftar, sementara tanggal lain tetap bisa dibaca. Ketuk tanggal kosong untuk melihat keterangan hari tersebut.
3. Buka bulan berikutnya dan sebelumnya. Pastikan judul bulan, tanggal dan isinya ikut berubah. Bulan tanpa agenda menampilkan pesan kosong. Akun di luar penugasan tidak melihat agenda pribadi pengguna lain.
4. Buka kalender Admin dan periksa bahwa tampilan detail hari serta filter modul masih sesuai perannya.
