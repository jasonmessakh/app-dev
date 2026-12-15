# Tahap 4 · Data demo SK dan hierarki pegawai

Paket testing lintas modul 2027 memakai database latihan baru. Lihat [panduan akun, pemasangan dan laporan](DEMO_TESTING_2027.md). Bagian berikut mendokumentasikan paket sebelumnya.

30 November 2026. Basis pengembangan adalah ZIP lengkap Tahap 3. Tahap ini menyiapkan 10 pendaftaran SK yang dapat dibuka sebagai BPE dan 10 pegawai dengan akun lintas modul. Semua identitas, kontak dan jawaban digunakan untuk simulasi.

## Memuat contoh

**Node lokal.** Gunakan Node 24 dan PostgreSQL 17. Arahkan `DATABASE_URL` ke database latihan dengan nama berakhiran `_demo` atau `_test`. Dari folder yang memuat `package.json`, jalankan perintah berikut. Untuk database yang sudah dimigrasi dan sudah berisi master serta Form Builder, cukup jalankan `npm run db:demo`.

```sh
npm ci --legacy-peer-deps
npm run db:deploy
npm run db:import:groups -- --check
npm run db:import:groups
npm run db:demo
npm run test:demo
npm run dev
```

**Docker Compose.** Untuk instalasi demo lokal dengan master sudah terpasang, dari folder proyek yang baru diekstrak jalankan perintah berikut. Opsi build mengambil skrip dari ZIP terbaru. Gunakan nilai lingkungan proyek lokal yang sudah berlaku. Untuk instalasi baru, ikuti penyiapan database di README terlebih dahulu.

```sh
docker compose -p eunike-clean run --rm --build migrate npm run db:import:groups -- --check
docker compose -p eunike-clean run --rm migrate npm run db:import:groups
docker compose -p eunike-clean run --rm migrate npm run db:demo
```

Buka `/login` pada aplikasi lokal (Compose bawaan memakai `http://localhost:3003/login`). Sandi awal seluruh 10 akun adalah **`@Eunike2027`**. Pada login pertama pengguna wajib membuat sandi pribadi baru sepanjang 12–256 karakter, lalu masuk kembali. Data SK memakai alur keluarga publik dengan tautan unik. Keluarga dan referensi di bawah tidak memerlukan akun pegawai atau sandi.

Perintah demo dijalankan terpisah dari migrasi dan startup web. Pemasangan memakai satu transaksi dan kunci PostgreSQL agar kegagalan dapat dibatalkan dan dua proses serentak tidak menambah salinan. Pada instalasi berisi 20 identitas utama, pengulangan mempertahankan pendaftaran dan akun yang sudah dipakai latihan. Nama, status aktif, data pendaftaran dan sandi yang telah diubah tetap tersimpan. Pengguna dapat melanjutkan latihan, mengubah sandi, atau memproses pendaftaran. Jika hanya sebagian identitas utama ditemukan atau identitas baru berbenturan dengan data yang sudah ada, pemasangan berhenti. Untuk mengulang latihan dari kondisi awal, siapkan database demo lain. Uji `test:demo` memeriksa kondisi awal sebelum login atau aktivasi pertama. Uji lama `test:hr:db` memerlukan database tes tersendiri yang masih kosong setelah migrasi.

## Direktori pegawai

Semua baris mempunyai peran **Karyawan HR**. Kode pegawai pada aplikasi memakai awalan `DEMO27-`. Nama di antarmuka diawali “Demo ·”. Atasan pada tabel adalah atasan langsung yang disimpan pada `hr_reporting_line`.

| Kode | Nama | Email login | Departemen | Peran tambahan | Atasan langsung |
|---|---|---|---|---|---|
| 01 | Mira Larasati | mira@demo.eunike.test | EUNIKE | Atasan 2 dan Atasan 1 | Puncak hierarki |
| 02 | Daniel Wirawan | daniel@demo.eunike.test | SK | Atasan 1 | Mira |
| 03 | Sinta Permata | sinta@demo.eunike.test | EUREKA | Atasan 1 | Mira |
| 04 | Nara Wijaya | nara@demo.eunike.test | EUNIKE | HRD | Mira |
| 05 | Tia Santika | tia@demo.eunike.test | SK | Petugas BPE (SK) | Daniel |
| 06 | Bayu Adinata | bayu@demo.eunike.test | SK | Pewawancara SK | Daniel |
| 07 | Livia Kusuma | livia@demo.eunike.test | SK | — | Daniel |
| 08 | Rio Mahardika | rio@demo.eunike.test | EUREKA | — | Sinta |
| 09 | Elsa Pramesti | elsa@demo.eunike.test | RSK | — | Sinta |
| 10 | Jovan Aditya dan Wina Anggraini | Raka Aditya | Diterima | Keluarga lama sudah memiliki kakak Rena. Pilih Tinjau dan aktifkan. Raka masuk SK Yusuf. Pilihan lama orang tua tidak mengubah grup pribadi atau menambah login. |

**Contoh alur atasan.** Pengajuan Livia menuju Daniel. Pengajuan Daniel sendiri menuju Mira karena Mira juga memegang Atasan 1. Persetujuan Daniel atas pengajuan Livia menyelesaikan tahap tersebut. Peran Atasan 2 belum menjadi persetujuan berjenjang. Mira tidak mempunyai atasan langsung, sehingga pengajuannya mengikuti jalur HRD pengganti apabila syarat pengajuan lain terpenuhi. Nara dapat membuka ruang HRD. Akses BPE dan wawancara hanya melekat pada Tia dan Bayu sesuai penugasan contoh. Tidak ada akun superadmin yang dibuat. Contoh ini mengisi struktur pegawai. Kebijakan tahun, kuota dan transaksi cuti mengikuti data HR pada database tujuan.

## Sepuluh pendaftaran SK

Masuk sebagai **Tia**, buka **Pendaftaran SK → Pendaftaran**, lalu pilih **Detail** pada nama pasangan. Setiap baris mempunyai satu pendaftaran dan satu Visi Misi yang saling tertaut. Periode simulasi adalah 2027, dengan tahapan pendaftaran pada Februari. Cabang memakai tiga pilihan dari master aplikasi. Isian Visi Misi, pendaftaran dan formulir pribadi yang sudah dikirim dapat dibaca melalui versi aktif Form Builder.

| No. | Ayah dan ibu | Anak yang didaftarkan | Status di daftar | Yang dapat diperiksa atau dilanjutkan |
|---|---|---|---|---|
| 01 | Arga Wisesa dan Maya Kirana | Ara Wisesa | Ditunda | Keputusan disimpan dari profil singkat. Nama anak tersedia pada Visi Misi. |
| 02 | Beni Utomo dan Lina Kartika | Niko Utomo | Tidak lanjut | Keluarga berhenti. Seperti kasus 01, tidak ada pembayaran, formulir orang tua atau referensi lanjutan. |
| 03 | Candra Satria dan Rani Melati | Laras Satria | Diajukan | Pendaftaran baru. Kedua formulir orang tua dan kedua referensi tersedia untuk diisi. |
| 04 | Damar Surya dan Tari Amalia | Nara Surya | Diajukan | Ayah dan referensi pertama sudah mengisi. Ibu dan referensi kedua masih menunggu. |
| 05 | Evan Pradana dan Nina Sasmita | Mika Pradana | Diajukan | Berkas pribadi lengkap, hadir di pertemuan, wawancara tatap muka terjadwal dengan Bayu. |
| 06 | Fajar Wibowo dan Sari Anggita | Tesa Wibowo | Diajukan | Dua anak dicatat, satu didaftarkan. Absen di pertemuan. Jadwal lama batal dan ada wawancara pengganti daring. |
| 07 | Gilang Saputra dan Vina Lestari | Kian Saputra | Diajukan | Wawancara selesai dengan rekomendasi dipertimbangkan. BPE dapat mengambil keputusan. |
| 08 | Hendra Baskara dan Rita Ayuning | Bima Baskara | Ditolak | Wawancara selesai dan rekomendasi serta catatan tersedia untuk ditinjau. |
| 09 | Ivan Mahesa dan Dina Puspita | Yara Mahesa dan Tania Mahesa | Diterima | Form menunggu. Isi grup ayah, ibu, Yara dan Tania melalui tautan keluarga, kemudian tinjau keempat pilihan di Admin → Daftar Ulang. |
| 10 | Jovan Aditya dan Wina Anggraini | Raka Aditya | Diterima | Daftar ulang terisi. Keluarga lama memiliki kedua orang tua dan kakak Rena. Di Admin → Daftar Ulang, pilih **Tinjau dan aktifkan**. Jovan memilih KBK 1 KG dan Turra Ortu Adulting, Wina memilih KBK 1 Athalia, dan Raka memilih SK Yusuf. Periksa grup setiap orang sebelum menyimpan. |

Formulir yang belum diisi mempunyai token acak baru saat instalasi pertama. Data yang melanjutkan pendaftaran menggunakan opsi pembayaran “Belum”. Demo tidak membuat bukti transfer atau mengirim pesan. Untuk memeriksa wawancara dari sisi petugas, masuk sebagai **Bayu** dan buka `/wawancara`. Untuk memeriksa akses karyawan biasa, gunakan **Livia** di `/hr`.

## Grup untuk latihan daftar ulang

Data latihan memakai UUID grup dari master yayasan. Impor master terlebih dahulu. Gunakan SK Yusuf atau SK Yosua untuk pilihan Balita. Kasus 10 memiliki profil orang tua tanpa login. Aktivasi anak tambahan tidak membuatkan login. Gunakan akun Member yang sudah ada untuk menguji portal.

Untuk mencoba kasus 09, masuk melalui pintu Admin sebagai Tia. Di **Admin → Daftar Ulang → Kelola**, gunakan **Salin tautan keluarga** dan buka tautan pada jendela privat. Isi grup untuk tiap orang dan kirim. Kembali ke jendela Admin, buka **Tinjau dan aktifkan**, periksa hasil, lalu aktifkan.

Kasus 09 dan 10 di atas menjelaskan instalasi demo baru. Pada instalasi demo dari versi sebelumnya, jalankan kembali `npm run db:demo` setelah mengimpor master resmi. Isian lama yang memakai UUID grup latihan lama perlu diperbarui melalui tautan keluarga sebelum diaktifkan. Keluarga membuka kembali formulir yang belum aktif untuk memilih grup pribadi. Pendaftaran yang sudah diaktifkan tetap memiliki riwayat aslinya.

## Catatan perubahan

| Berkas | Perubahan |
|---|---|
| `src/db/demo/fixtures.ts` | Direktori akun demo, nama keluarga, pengenal stabil dan sandi awal. |
| `src/db/demo/employees.ts` | Satu identitas login, profil, pegawai, penempatan dan peran per orang. Sandi awal di-hash dengan fungsi aplikasi. |
| `src/db/demo/registrations.ts` | Visi Misi, pendaftaran, anak, orang tua, referensi, jawaban versi formulir, wawancara, kehadiran, daftar ulang dan keluarga lama untuk kasus 10. |
| `src/db/seed-demo.ts`, `package.json` | Perintah `db:demo`, pemeriksaan database tujuan serta penanganan pemasangan ulang. |
| `tests/demo/fixtures.integration.ts` | Perintah `test:demo` untuk memeriksa keadaan awal pegawai dan pendaftaran pada PostgreSQL. |
| `README.md`, `AGENTS.md`, `docs/CHECKPOINT_SK.md`, checkpoint ini | Titik masuk sesi berikutnya, petunjuk instalasi, akun login, hierarki dan skenario penerimaan. |

Database menggunakan skema dan migrasi Tahap 3. Data contoh ditambahkan ke tabel yang sudah digunakan halaman dan aksi server. Pengisian demo tidak mengatur ulang peran akun yang sudah ada. Peta status modul tetap berlaku.

## Verifikasi sesi Tahap 4

- PostgreSQL 17.9. Migrasi dan seed master berhasil pada database baru. Dua instalasi demo secara serentak menghasilkan satu batch. Dua uji keadaan awal lulus, mencakup 10 hash sandi, 10 set peran dan penempatan, 9 hubungan atasan, jumlah pendaftaran, status dan relasi SK.
- Chromium pada build produksi. Sepuluh email masuk dengan sandi awal dan mencapai halaman wajib ganti sandi. Pada salinan khusus uji, BPE, pewawancara, atasan, HRD dan pegawai biasa mengganti sandi dan masuk kembali ke layanan masing-masing. BPE melihat 10 baris pendaftaran dan mengaktifkan kasus 10. Keluarga itu kemudian memiliki empat anggota. Karyawan biasa yang diuji tidak dapat membuka daftar pendaftaran admin.
- Pengulangan seed setelah uji browser mempertahankan sandi baru dan status aktif keluarga. Percobaan memasang fixture pada database bernama `postgres` ditolak.
- TypeScript dan build produksi Next.js lulus. Uji regresi portal (13) dan unit HR (8) lulus. Integrasi HR (16 subuji + 1 induk) dan integrasi aktivasi SK (1) lulus pada database tes terpisah. Uji operasional ini dilakukan dengan Node lokal. Perintah Compose diberikan untuk lingkungan yayasan.
- Hasil pengujian Tahap 3 tetap tercatat di checkpoint sebelumnya. Langkah berikutnya adalah UAT yayasan dengan akun demo sesuai tanggung jawab masing-masing. Deployment VPS dan keputusan untuk memulai Group masih terbuka.
