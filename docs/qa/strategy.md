# Pengujian dan penerimaan perubahan

Paket testing lintas modul 2027 memakai database latihan baru. Lihat [panduan akun, pemasangan dan laporan](../DEMO_TESTING_2027.md).

Baca [skenario portal, aktivasi dan kalender](portal-kalender.md) untuk penerimaan rilis 1 Desember 2026. Hasil historis di dokumen clone mengacu pada source sebelum perubahan portal.

Gunakan Node 24 serta PostgreSQL 17 agar hasil dekat dengan Dockerfile dan Compose. Gunakan dependensi dari lockfile. Jalankan dari direktori yang berisi `package.json`. Seluruh database, akun, unggahan dan nama dalam uji harus menggunakan fixture lokal.

## Suite milik proyek

| Perintah npm | Sumber | Perilaku yang diuji |
|---|---|---|
| `npm run test:hr` | `tests/hr/domain.test.ts`, `tests/hr/monthly-report.test.ts` | Aturan hitung hari, saldo dan penilai. Untuk rekap bulanan, uji mutasi, dua pegawai bernama sama, pegawai tanpa hari efektif, urutan unit, filter kategori dan hasil pecahan hari. |
| `npm run test:hr:xlsx` | `tests/hr/monthly-report-xlsx.test.ts` | Struktur lembar Excel rekapan HRD, kolom per bulan, tipe sel, total dan penanganan filter kategori. |
| `npm run test:portal:hr-ui` | `tests/portal/hr.browser.ts` | Uji Chromium terhadap portal HR. Gunakan database fixture di loopback yang namanya berakhiran `_test` dan jalankan aplikasi pada DB yang sama. Atur `HR_TEST_APP_URL` ke URL server uji lokal, serta `HR_TEST_CHROMIUM` bila memakai biner Chromium setempat. |
| `npm run test:portal` | `tests/portal/session-home.test.ts` | Pemilihan tujuan, pembatasan pintu Admin, penugasan lama maupun rangkap dan pengalihan yang diizinkan. |
| `npm run test:hr:db` | `tests/hr/database.integration.ts` | Database **baru** berakhiran `_test`, baseline dan data referensi sudah terpasang, jumlah akun dan pegawai nol. Satu skenario induk dengan subuji yang berbagi keadaan. Menguji transaksi, konflik pengajuan serentak, idempotensi, akses, kebijakan, relasi pegawai, berkas bukti serta laporan. |
| `npm run test:group-import` | Impor katalog yayasan | Periksa impor berulang serta normalisasi grup, penanganan selisih dan konsistensi katalog pada basis lokal berakhiran `_test`. |
| `npm run test:sk:db` | `tests/sk/activation.integration.ts` dan `tests/sk/attendance.integration.ts` | Menguji aktivasi keluarga, pilihan beberapa grup per orang, pemakaian profil dan akun Staff yang cocok, kegagalan transaksi, pengiriman serentak, serta pencatatan absensi calon SK. Memerlukan database uji. |
| `npm run test:sk:activation-ui` | `tests/sk/activation.browser.ts` | Menguji pengisian formulir melalui tautan keluarga dan aktivasi dari daftar Admin BPE di Chromium. Migrasikan database lokal berakhiran `_test`, pasang master dengan `npm run db:import:groups` lalu jalankan server aplikasi pada database tersebut. Tetapkan `SK_TEST_APP_URL` dan, jika perlu, `SK_TEST_CHROMIUM` ke lokasi biner Chromium. |
| `npm run test:calendar:db` | `tests/calendar/calendar.integration.ts` | Memeriksa jadwal SK, hari efektif HR, batas tanggal lokal dan rincian agenda yang diizinkan menurut peran. |
| `npm run test:demo` | `tests/demo/fixtures.integration.ts` | Memeriksa 10 akun contoh, penempatan dan atasan, peran serta sandi awal, lalu 10 status keluarga dan kaitan isian, wawancara, absensi dan daftar ulang. Memeriksa pilihan dari katalog resmi, form keluarga dengan dua anak, serta pilihan grup tersimpan per individu. Memerlukan `db:demo` lebih dahulu. |

Suite portal menguji fungsi pemilihan halaman secara langsung. Untuk membuktikan sesi cookie, lakukan login melalui form web. Suite demo memeriksa keadaan data hasil seed. Untuk membuktikan pengiriman formulir baru, jalankan alur publik secara interaktif.

## Urutan pada database baru

Siapkan `DATABASE_URL` privat dengan name berakhiran `_test`; pastikan menunjuk ke server uji. Set `HR_PROOF_DIR` dan `UPLOAD_DIR` ke direktori uji yang dapat ditulis. Untuk ulangan penuh gunakan database baru agar pemeriksaan prasyarat HR tetap bermakna.

```sh
npm ci --legacy-peer-deps --no-audit --no-fund
npm run typecheck
npm run test:hr
npm run test:hr:xlsx
npm run test:portal
npm run db:check
npm run db:deploy
npm run db:import:groups -- --check
npm run db:import:groups
npm run test:group-import
npm run db:check
npm run test:hr:db
npm run test:sk:db
npm run test:calendar:db
npm run db:demo
npm run test:demo
npm run build
```

Uji idempotensi pemasangan fixture dengan mengulangi `db:demo` dan `test:demo` **sebelum** menggunakan akun demo atau mengubah status pendaftaran. Hasil seed kedua seharusnya menyatakan data demo sudah terpasang. Saat migrasi baseline sudah tercatat, `db:check` membandingkan checksum riwayat baseline dan menginventarisasi status grup sebelum migrasi. Uji terpisah diperlukan untuk mendeteksi drift manual objek yang telah terpasang.

## Matriks regresi lanjutan

| Perubahan | Pemeriksaan minimum | Kriteria penerimaan |
|---|---|---|
| Login, profil, peran | Portal unit, HR DB, browser anggota dan admin | Rotasi awal, login ulang, pengalihan ke beranda tepat, direktori HR menampilkan peran yang berlaku, logout mencabut sesi. |
| Wawancara | Dua pewawancara dengan tugas berbeda dan satu BPE | Daftar dan detail hanya membuka jadwal yang diizinkan. Keputusan dapat dibaca kembali oleh petugas yang tepat. |
| Form publik dan daftar ulang | Mulai dari visi-misi, buat pendaftaran, lengkapi tautan orang tua/referensi, putuskan, isi daftar ulang, aktivasi | Versi dan jawaban terhubung dengan subjek yang benar. Keputusan dan profil keluarga dapat ditelusuri. Tautan tidak dikenal atau sudah terpakai ditangani sesuai aturan versi yang diuji. |
| Absensi / ekspor SK | BPE atau admin membuka sesi, mengisi hadir/tidak hadir, mengunduh dua CSV; anggota membuka URL yang sama | Perubahan terlihat setelah muat ulang. CSV memiliki BOM, judul kolom, delimiter dan nilai yang kompatibel. Pengguna tanpa peran yang sesuai ditolak. |
| HR | Dua karyawan dan atasan yang berbeda, HRD dan admin | Karyawan hanya melihat permohonannya; atasan terbatas ke tugas sendiri; saldo direkonsiliasi setelah putusan dan pembatalan; hak HRD tidak tersirat dari superadmin. |
| Rekap Admin HRD | Tahun berjalan dan lampau, pegawai tanpa pengajuan, mutasi antarunit, setengah hari dengan dan tanpa potongan, durasi 2 dan 4 jam, filter kategori dan unduhan Excel | Detail, kartu, tiga kolom per bulan, total tahun dan lembar Excel merekonsiliasi hari yang sama. [Kasus uji laporan](../modules/cuti.md#rekap-bulanan-dan-ekspor-excel). |
| Kalender dan modul berjadwal | Uji sumber yang berubah dengan akun peserta, petugas dan Admin yang berwenang, serta akun di luar cakupan | Perubahan dan pembatalan terlihat ketika dibaca ulang. Jumlah peserta atau catatan kehadiran tidak menggandakan agenda. |
| CSS, navigasi, PWA | Lebar ponsel dan desktop; interaksi keyboard, fokus, kontras, navigasi offline setelah registrasi SW | Tombol dapat diakses, menu dapat ditutup, konten terbaca, fallback offline dan kembali online sesuai `public/sw.js`. |
| Operasional | Simulasi deploy pada salinan database, pulihkan dump dan lampiran ke volume terpisah | Kondisi data dan akses atas beberapa lampiran sampel cocok; catat waktu pemulihan sebelum memutuskan rilis. |

Baris di atas adalah rancangan UAT. Hasil eksekusi audit tercantum dalam [baseline](../01-project-audit/baseline-verification.md). Simpan hasil per skenario dengan versi sumber, lingkungan, peran sintetis, harapan, hasil, waktu dan bukti yang disamarkan.

## Definition of Done

1. Kaitkan perubahan ke kebutuhan dan jalur pengguna. Untuk skenario rusak, tunjukkan perilaku sebelum dan sesudah serta file yang mengendalikannya.
2. Jalankan pemeriksaan dokumentasi, typecheck, suite terkait dan build. Untuk mutasi DB, jalankan jalur migrasi dan regresi transaksi pada database uji baru.
3. Verifikasi jalur normal dan akses yang ditolak, operasi berulang/bersamaan bila relevan, serta dampak terhadap data versi lama.
4. Sinkronkan inventaris, aturan akses, modul, changelog dan bukti verifikasi. Cantumkan langkah yang gagal, terblokir atau masih membutuhkan UAT serta dampaknya terhadap rilis.

## UAT direktori keluarga, akun dan katalog Admin

Gunakan keluarga, profil dan akun sintetis pada basis lokal berakhiran `_test`. Jalankan integrasi HR pada database baru sebelum suite yang membuat akun dan pegawai. Verifikasi melalui menu, URL langsung dan pengiriman action yang memiliki efek tulis.

| Subjek | Skenario penerimaan |
|---|---|
| Akun | Akun rangkap muncul sekali pada setiap peran yang dimiliki. Periksa peran lama, profil, tanpa peran, peran HR bernama karyawan, hasil kosong, dan izin ubah peran sendiri/terakhir. |
| Grup | Arsipkan lalu pulihkan grup yang sudah mempunyai anggota, histori dan sesi. Bandingkan data lama, laporan semester dan akses pengurus pada kedua keadaan. BPE boleh mengelola anggota sesuai aturan yang ada dan ditolak ketika mencoba mengubah katalog. |
| Tipe | Nonaktifkan tipe yang sedang dipakai. Hitungan mencakup grup aktif dan arsip, grup lama tetap dapat beroperasi sesuai statusnya, grup baru memerlukan tipe aktif, dan semua referensi lama bertahan. |
| Keluarga | Uji pencarian, perpindahan halaman sambil membawa pencarian, nama kembar, keluarga tanpa anggota, anak tanpa akun, dan anggota tanpa grup. Cek grup yang diikuti dan statusnya, termasuk arsip. Bandingkan halaman sebagai Super Admin, BPE, HRD, Member, pengurus, sesi tanpa login dan sesudah peran dicabut. Uji URL pasangan keluarga–profil yang tidak terhubung serta absennya data pribadi di respons. |

Gunakan `npm run test:groups`, `npm run test:group-import`, `npm run test:portal`, `npm run test:sk:db` serta `npm run test:family:db`. Untuk tes browser, jalankan aplikasi lokal yang memakai database `_test` yang sama. Isi `SK_TEST_APP_URL` dengan URL lokal aplikasi dan `SK_TEST_CHROMIUM` dengan lokasi executable Chromium. Jalankan `npm run test:family:ui` untuk batas akses direktori serta `npm run test:admin:ui` untuk penyimpanan akun tersaring, pencabutan izin pada formulir terbuka dan konfirmasi arsip. Tes filter akun berada di `tests/portal/account-filter.test.ts`. Tinjau juga tes integrasi absensi dan laporan semester, lalu jalankan `npm run check:docs -- --base-dir <salinan-rilis-awal>`, typecheck dan build. Hasil penerimaan operator dicatat terpisah dari pemeriksaan otomatis.

Untuk uji rilis durasi, bandingkan pengajuan setengah hari tanpa potongan dengan setengah hari yang memotong saldo. Periksa bobot laporan 1 dan 0,5 pada masing-masing kasus. Uji pula 2 jam dan 4 jam pada jenis pemotong saldo, satu izin lintas jenis per tanggal, dua kiriman serentak dan pengajuan ulang setelah status akhir.

## Absensi keluarga dan kebijakan tipe

Ikuti [kasus integrasi, lintas peran dan UAT](absensi-keluarga.md). `test:sk:db` mencakup aktivasi dan absensi calon. Jalankan juga `test:sk:member-db` dan `test:sk:member-report` untuk roster serta angka semester anggota, `test:groups` untuk perubahan peran, dan `test:calendar:db` untuk kalender. Uji fresh-install dan upgrade dari 0006 pada DB lokal sintetis masing-masing. Periksa hostname, nama basis aktual dan akhiran `_test` sebelum setiap rangkaian.

## Kelas BOR dan pertemuan

Jalankan [skenario lintas grup, role, perangkat dan pembatalan](bor-pertemuan-qr.md) dengan data sintetis. Uji migrasi bersih dan peningkatan dari 0007 pada dua basis data PostgreSQL lokal berakhiran `_test`. Periksa host, nama database aktual dan URL aplikasi. Simpan perbandingan angka dan roster lama, kemudian jalankan tes pada saat batas waktu WIB serta dua pengiriman yang beririsan. Hasil uji teknis dan bukti penerimaan yayasan dicatat terpisah.
