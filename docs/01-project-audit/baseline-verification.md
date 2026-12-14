# Baseline sumber unggahan

Pengujian pada 1 Desember 2026 menggunakan salinan sementara dari isi `Eunike-SuperApp-2027(2).zip`. Sumber yang dinilai adalah paket yang diunggah pada sesi ini. Hasil berikut diukur ulang tanpa memakai angka pengujian dalam checkpoint terdahulu.

## Lingkungan dan metode

Linux x64, Node 24.22.3, npm 11.19.1, Next 15.5.29, PostgreSQL 17.9. Instalasi menggunakan tarball yang tersedia di cache npm dengan integritas lockfile. PostgreSQL adalah server native dari paket biner `@embedded-postgres/linux-x64@17.9.0-beta.17` yang terpisah dari runtime aplikasi. `initdb` membuat cluster baru. Server menerima koneksi hanya melalui loopback selama rangkaian uji. Nama basis data berakhiran `_test`; seluruh identitas, sandi, catatan dan berkas uji bersifat sintetis. Tidak ada DSN atau data dari instalasi yang sedang berjalan.

Docker tidak tersedia di host audit. Tahap runtime image direproduksi lokal dengan menyalin `public` dan `.next/static` ke direktori standalone setelah build; mesin menjalankan `node .next/standalone/server.js`. Akses browser menggunakan Playwright dan Chromium headless. Pengujian tidak memerlukan email atau WhatsApp.

| Pemeriksaan | Status | Bukti eksekusi |
|---|---|---|
| Instalasi | **Passed** | `npm ci --offline --legacy-peer-deps --no-audit --no-fund`, 107 paket lokal terpasang. Tidak ada penulisan lockfile untuk mengubah resolusi. |
| Tipe dan build | **Passed** | `npm run typecheck` dan `npm run build` keluar dengan kode 0. Next menyelesaikan kompilasi, prerender dan pengumpulan trace. |
| Domain HR | **Passed** | `npm run test:hr`, 8/8. |
| Beranda peran | **Passed** | `npm run test:portal`, 13/13. |
| Migrasi dan seed | **Passed** | `db:check` pada DB baru melakukan rollback; `db:deploy` memasang baseline, data referensi dan empat form; `db:check` kedua selesai setelah baseline terpasang. |
| HR transaksional | **Passed** | `test:hr:db`, 17/17 dari Node, terdiri atas satu induk dan 16 subuji. Termasuk dua pengajuan bersamaan, penolakan akses dan idempotensi. |
| Aktivasi keluarga | **Passed** | `test:sk:db`, 1/1. Meliputi aktivasi serentak, keluarga baru, anak berikutnya dan review manual. |
| Fixture demo | **Passed** | `db:demo` menambahkan 10 pendaftaran dan 10 pegawai. `test:demo`, 2/2. Seed kedua mengenali data terpasang, dan suite kedua tetap 2/2. |
| Standalone dan GET publik | **Passed** | Server menyatakan siap. GET 2xx untuk `/`, `/visi-misi`, `/pendaftaran`, `/bantuan`, `/login`, manifest, service worker dan ikon 192. |
| Sesi dan otorisasi | **Passed** | Tanpa sesi, 4 GET dialihkan ke login. Melalui form, dua akun baru (admin dan anggota) diarahkan ke `/password`; keduanya mengganti sandi dan login ulang. Tujuan hasil masing-masing `/admin/home` dan `/portal`. Logout anggota kembali ke login. |
| Halaman admin dan HR | **Passed** | Browser bersesi admin memperoleh 200 pada akun, absensi, daftar pendaftaran, daftar ulang, pengaturan form dan kebijakan HR. |
| Unduhan CSV | **Passed** | Dua GET bersesi admin memberikan attachment CSV dengan BOM UTF-8. Rekap SK mempunyai 14 baris termasuk judul × 45 kolom; absensi 7 baris termasuk judul × 11 kolom pada DB sintetis ini. Anggota dialihkan ke login dengan pesan akses untuk kedua ekspor. |
| Container Compose, backup/restore operasional, deploy aktual | **Not executed** | Host tidak memiliki Docker; pengujian lokal menggunakan Node/PostgreSQL nyata. Tidak ada target rilis, dump produksi atau data asli yang dipakai. |
| UAT menyeluruh dan integrasi perangkat | **Requires manual verification** | Alur bisnis di meja petugas, aksesibilitas/ponsel fisik, install PWA/offline dan serah-terima operasional masih memerlukan pengujian terpisah. |

Kelima suite asli menghasilkan 41 hasil lulus bila setiap suite dihitung sekali, termasuk satu induk uji HR. Ulangan seed/demo memeriksa idempotensi dan tidak menambah jumlah kasus unik. Kendala pada harness yang diselesaikan adalah pembatasan soket Unix (dipindah ke TCP loopback) dan wrapper Chromium sistem tanpa executable (diganti dengan executable headless lokal). Pemeriksaan CSV menggunakan `fetch` dalam origin browser agar cookie sesi Secure mengikuti perilaku browser yang diuji.

Prosedur reproduksi ada di [strategi pengujian](../qa/strategy.md) dan [runbook pengembangan](../operations/runbook.md). Lihat [verifikasi runtime klon](../qa/clone-runtime.md) untuk percobaan pada kode setelah penataan.
