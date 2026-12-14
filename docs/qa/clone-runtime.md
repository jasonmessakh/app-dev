# Verifikasi runtime klon dan kesetaraan ekspor

Pada 1 Desember 2026, kode yang sudah mengekstrak fungsi bersama CSV diuji secara independen pada salinan sementara klon. Instalasi, build, database dan akun dibuat baru. Kode aplikasi yang dijalankan dan lockfile dicocokkan terhadap klon. Skrip dokumentasi pada package.json diselesaikan dan diperiksa terpisah dari build runtime ini. File instruksi bersarang yang ditambahkan selagi pengujian berjalan tidak dirujuk runtime.

| Bidang | Baseline | Klon | Keterangan |
|---|---|---|---|
| Instalasi lockfile, typecheck, build standalone | Lulus | Lulus | Node 24.22.3 / npm 11.19.1, Next 15.5.29. Keduanya menghasilkan manifest App Router dengan 40 entri identik, termasuk halaman internal `/_not-found`. |
| Migrasi PostgreSQL 17.9 | Lulus | Lulus | Pengecekan transaksi sebelum dan sesudah `db:deploy`. Seed form memuat 29 pertanyaan visi-misi, 49 pendaftaran, 49 individu, 27 referensi. |
| Kelima suite asli | 41 lulus | 41 lulus | HR domain 8, portal 13, HR DB 17 termasuk induk, SK DB 1, fixture demo 2. Tidak ada kegagalan atau skip. Pengulangan `db:demo` dan `test:demo` juga lulus pada masing-masing database. |
| Startup lokal | Siap | Siap | Menjalankan `server.js` hasil standalone dengan dua grup aset yang juga disalin Dockerfile. |
| Halaman dan aset publik | 8 GET lulus | 8 GET lulus | Beranda, visi-misi, pendaftaran, bantuan, login, manifest, service worker dan ikon 192. Status 2xx. |
| Akun tanpa sesi | 4 dialihkan | 4 dialihkan | `/portal`, `/hr`, `/admin/export`, `/admin/absensi/export` merespons pengalihan login. |
| Login dan ganti sandi | Lulus | Lulus | Dua akun buatan via `db:create-user` dengan peran `admin` atau `anggota`. Login mengarah ke `/password`; perubahan sandi diikuti login ulang. Beranda aktual adalah `/admin/home` atau `/portal`. Logout anggota mengembalikan halaman login. |
| Halaman yang memerlukan admin/BPE/HR | 6 GET lulus | 6 GET lulus | Akun admin mengakses `/admin/akun`, `/admin/absensi`, `/admin/pendaftaran`, `/admin/daftar-ulang`, `/admin/setting/form` dan `/hr/admin/policy`. GET dilakukan dari sesi browser login. |
| Perizinan ekspor | Lulus | Lulus | Admin mendapat unduhan CSV ber-BOM, dengan content-type dan disposition yang benar. Anggota diarahkan ke pesan akses untuk kedua rute. |

## Pengujian perubahan yang menyentuh runtime

Agar perbedaan waktu, UUID dan identitas uji tidak mengaburkan perbandingan, server build lama dan baru dijalankan bersamaan di dua port loopback dengan **database uji yang sama**. Keduanya membaca kondisi fixture setelah suite integrasi serta seed demo. Browser bersesi admin mengunduh setiap rute dari masing-masing origin. Syarat lulus adalah persamaan seluruh byte, tanpa normalisasi nilai. Tajuk CSV kemudian diperiksa bersama seluruh baris dengan parser CSV.

| Rute | Bentuk termasuk judul | Ukuran identik | SHA-256 hasil yang sama |
|---|---|---:|---|
| `/admin/export` | 14 baris × 45 kolom | 7.794 byte | `44ea620a7363ee98ca0a4b89ebdb72f8ff3d1f0eb16385b9c4712acdc52bd262` |
| `/admin/absensi/export` | 7 baris × 11 kolom | 1.374 byte | `4f8300769997cf45689c83c3a111f334e7036a89837ba77ac388f6e7f5dac48c` |

Hash menandai pengukuran pada fixture sesi audit ini. Pembuatan ulang database uji menghasilkan nilai waktu atau UUID baru. Untuk reproduksi, masukkan data sekali, arahkan kedua server ke database uji tersebut lalu bandingkan dua unduhan dari rute yang sama pada keadaan data yang sama.

## Batas kesimpulan

**CONFIRMED** untuk build, rute yang dihasilkan, suite logika dan integrasi di atas, sesi dua peran serta ekspor pada data uji. Hasil ini mendukung kompatibilitas perubahan pada kode CSV. Penilaian penuh terhadap setiap kombinasi peran/perangkat, database historis dengan variasi data lapangan, penerimaan yayasan, instalasi PWA di perangkat asli, build image Alpine, dan restorasi produksi memerlukan verifikasi tersendiri. Dokumen ini membahas pengujian runtime; pengujian tata kelola dokumentasi dan skenario tambahan dilaporkan terpisah.

## Navigasi setelah login

Kedua build juga diuji menggunakan Chromium 158 dalam mode multiproses dan proxy TLS loopback sementara. Setelah rotasi sandi, superadmin membuka **Akun & Peran** dari tautan halaman pemilihan modul lalu memuat ulang dokumen penuh di `/admin/akun`. Cookie sesi bertanda Secure tersedia dan kedua browser tetap di halaman akun. Tautan aplikasi, ekspor, peran anggota dan logout juga lulus dalam percobaan HTTPS ini. Proxy merupakan alat uji dan tidak ditambahkan ke konfigurasi rilis.

Pada percobaan awal dengan Chromium headless satu proses dan beberapa konteks, permintaan navigasi dokumen tidak membawa cookie, meskipun permintaan dari halaman masih membawanya. Proxy menerima navigasi tanpa cookie dan aplikasi merespons dengan pengalihan ke login. Mengulangi skenario dengan Chromium multiproses mengatasi masalah pada harness. Uji menggunakan data sintetis dan sesi baru, tanpa menyimpan token dalam laporan.

Pada HTTP dengan hostname localhost, kedua build juga lulus dengan Chromium multiproses. Satu percobaan baseline mencapai batas waktu saat menunggu transisi setelah penggantian sandi. Pengulangan yang menunggu halaman sandi selesai memuat berhasil hingga login ulang, muat ulang halaman akun dan logout. Uji lokal ini tidak menggantikan uji HTTPS dengan domain dan proxy instalasi tujuan.
