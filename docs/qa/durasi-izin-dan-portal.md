# Revisi durasi pengajuan dan portal per peran

11 Desember 2026. Rilis ini melanjutkan paket testing lintas modul 2027. Acuan perilaku HR ada di [pengaturan jenis](../modules/pengaturan-hr.md) dan [modul cuti](../modules/cuti.md). Untuk portal pribadi, lihat [identitas](../modules/identitas.md) dan [kalender](../calendar.md).

## Kontrak untuk pengembangan berikutnya

- Super Admin mengatur setengah hari pagi/siang, 2 jam, 4 jam dan sehari penuh per jenis. Sehari penuh aktif secara bawaan. Jenis aktif harus memiliki sedikitnya satu durasi. Formulir pegawai hanya menawarkan pilihan yang diaktifkan. Semua durasi parsial memakai satu tanggal.
- Simpan durasi asli pada permohonan. Selama pengajuan 2 atau 4 jam, sistem melewati alokasi saldo walau jenis tersebut memakai potongan untuk pilihan sehari penuh atau setengah hari. Satu hari kerja yang memuat pengajuan parsial tanpa potongan memiliki bobot rekap 1. Ini berlaku di statistik pribadi, tabel bulanan dan Excel. Setengah hari dengan potongan memakai 0,5. Aturan hari kerja dan status menentukan tanggal yang masuk rekap.
- Periksa duplikasi pada pegawai dan tanggal efektif di seluruh jenis berkategori IZIN. Permohonan berstatus menunggu, disetujui, atau pembatalan diajukan mengunci tanggal tersebut. Penolakan, penarikan, atau pembatalan final membukanya kembali. Layanan mengulangi pemeriksaan saat mengirim, di dalam transaksi yang mengunci baris pegawai. Dua permohonan izin pagi dan siang juga tunduk pada batas satu izin.
- H2 dan H4 menyatakan lama izin. Karyawan memilih durasi dan tanggal. Modul ini tidak menentukan jam mulai atau rentang jam dalam kalender. Ketika tanggal efektif bertabrakan dengan kategori lain, layanan tidak dapat menyatakan dua permohonan berjam berlangsung pada waktu berbeda tanpa data jam mulai.
- Pada Beranda HP, tampilkan bagian Staf hanya untuk peran karyawan di profil. Peran akun lama bernama karyawan memetakan tugas Admin BPE. BPE memiliki pintasan Absensi calon SK di bagian Member. BPE tanpa peran karyawan di profil tetap bisa mencatat kehadiran calon lewat pintasan tersebut. Absensi anggota per grup memiliki alur tersendiri.
- Legenda kalender pribadi memakai penugasan akun. Member biasa melihat SK. Peran HR yang relevan mendapatkan Kepegawaian. Pengguna dengan kedua penugasan melihat keduanya. Kueri agenda tetap memeriksa hak atas setiap sumber.

## Memperbarui instalasi

Gunakan kode dan migrasi dari paket yang sama. Untuk demo Docker yang pernah dipasang, gunakan kembali berkas lokal `.env.testing-2027` instalasi itu dan jalankan `npm run demo:lab`. Peluncur menggunakan kembali volume proyek. Untuk instalasi Node dengan PostgreSQL, gunakan `npm run db:migrate` di lingkungan tujuan sebelum menjalankan aplikasi versi baru. Petunjuk pencadangan dan pemulihan ada di [runbook](../operations/runbook.md).

Migrasi 0005 mengaktifkan sehari penuh pada jenis lama dan mempertahankan pilihan setengah harinya. Setelah pembaruan, Super Admin dapat mengaktifkan pilihan 2 jam dan 4 jam dari **Pengaturan cuti → Jenis pengajuan**. Instalasi demo baru menyediakan contoh per jam pada jenis izin simulasi. Seed pada instalasi demo yang sudah dipakai mempertahankan transaksi dan pilihan operator.

Migrasi menyesuaikan bobot rekap historis untuk setengah hari tanpa alokasi potongan. Durasi permohonan lama dan saldo tersimpan dipertahankan. Bila dahulu ada dua izin parsial sah di tanggal yang sama, masing-masing tetap tersimpan dan masing-masing menyumbang bobotnya di laporan. Batas satu izin aktif berlaku saat pratinjau dan pengiriman baru. Rincian migrasi ada di [panduan database](../database/migrations.md).

## Cara memeriksa hasil pada aplikasi

1. Buka jenis simulasi Izin. Coba jenis dengan opsi sehari penuh saja, parsial saja, dan gabungan. Masuk sebagai pegawai. Pastikan satu tanggal muncul saat memilih setiap durasi parsial. Beralih ke sehari penuh dan coba dua tanggal kerja.
2. Aktifkan 2 jam dan 4 jam pada jenis berkategori Izin yang juga menerima sehari penuh dengan potongan saldo. Ajukan 2 jam. Periksa potongan nol, durasi asli pada rincian, saldo sebelum/sesudah, serta bobot 1 di rekap dan Excel setelah persetujuan.
3. Coba izin lain di tanggal yang sama dari dua tab, termasuk kombinasi dua jenis izin. Pastikan hanya satu pengajuan aktif yang tersimpan. Ulangi setelah pegawai menariknya, setelah penolakan, dan setelah pembatalan final.
4. Masuk sebagai Member murni, BPE tanpa peran karyawan, karyawan tanpa tugas SK, dan karyawan dengan tugas SK. Cocokkan bagian Beranda, legenda Kalender dan agenda yang terlihat. BPE dapat membuka daftar calon. Member biasa hanya dapat membuka layanan sesuai tugasnya.
5. Pada demo baru, tampilkan laporan HRD tahun 2027 untuk semua unit. Jumlah awal yang diharapkan adalah cuti 9, sakit 8 dan izin 6. Buka pengajuan sumber untuk melihat perbedaan antara durasi, potongan dan nilai laporan. Lihat [panduan testing](../DEMO_TESTING_2027.md).

## Bukti pemeriksaan edisi ini

- Sebanyak 48 tes repositori terpilih lulus dengan pemuat TypeScript lokal. Cakupan meliputi logika HR, peran, pengurutan dan laporan. Lingkungan pemeriksaan Excel memakai JSZip 3.10.1, sedangkan lockfile menetapkan 3.10.2.
- Sebanyak 15 skenario layanan tambahan lulus dengan adaptor database dalam memori. Pemeriksaan mencakup dua durasi per jam, kebijakan potong/bebas saldo, konflik kategori izin, status pembatalan dan rekap XLSX. Kombinasi izin 2 jam, izin 4 jam, setengah hari bebas potongan dan setengah hari dengan potongan memberi nilai laporan 3,5 pada empat tanggal efektif.
- Tujuh kombinasi peran diuji pada komponen Beranda dan kalender menggunakan sesi serta agenda simulasi. Interaksi komponen formulir dan pengaturan berhasil diperiksa di Chromium terisolasi menggunakan React 18 dan pengganti router/server actions. Aplikasi target memakai React 19.
- Pemeriksaan indeks sumber, kontrak aksi, kamus data dan sidik PDF berhasil. Migrasi 0005, transaksi serentak di PostgreSQL, build Next.js dari lockfile, dan alur browser terhadap aplikasi lengkap masih memerlukan lingkungan pengembangan dengan dependensi proyek dan PostgreSQL 17. Gunakan basis uji baru berakhiran `_test` untuk suite HR. Lihat [strategi QA](strategy.md).
