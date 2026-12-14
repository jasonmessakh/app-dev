# Serah terima pengembangan Eunike SuperApp

## Sumber yang diperiksa

Paket ini melanjutkan `Eunike-Admin-2026-12-10(2).zip` (404 berkas dalam folder `superapp-Eunike/`). SHA-256 arsip masukan adalah `5e6601c9bac4ab6310dd1a67e773eed11e0eec783bf8c4a5766604b742b2d115`. [Laporan Admin](rilis-admin-2026-12-10.md) menyimpan hasil pengujian rilis sebelumnya. [Manifest klon awal](../01-project-audit/clone-manifest.md) dan utilitas `tools/verify_clone.py` mengacu pada paket historis 1 Desember.

Aplikasi lama FlutterFlow dan Xano menjadi rujukan ketika menyusun ulang proses bisnis. Versi yang dibangun di sini memakai Next.js dan PostgreSQL. Komentar di `src/db/schema.ts` dan `src/db/schema-admin.ts` menandai struktur asal. Untuk menilai cakupan sebuah fitur, ikuti pemanggil tabel dari rute, aksi, layanan dan tes. Arsip ini tidak menyertakan ekspor asli lengkap dari Xano untuk membuktikan kesetaraan seluruh tabel lama.

## Titik masuk untuk perubahan fitur

| Permintaan | Mulai dari | Verifikasi terkait |
|---|---|---|
| Pendaftaran dan aktivasi keluarga | [Pendaftaran SK](../modules/pendaftaran-sk.md), [aktivasi](../modules/aktivasi.md), `src/app/(user)/`, `src/lib/sk-activation.ts` | `test:sk:db`, `test:sk:decision`, `test:sk:activation-ui` |
| Kehadiran calon SK | [Absensi calon](../modules/absensi-sk.md), `src/lib/attendance.ts`. Pesertanya pasangan pendaftar dalam sebuah sesi. | `test:sk:db`, `test:sk:csv` |
| Keanggotaan, pengurus dan absensi anggota | [Manajemen Grup](../modules/group.md), [Absensi Anggota](../modules/absensi-anggota.md), `src/group-management/`, `src/lib/member-attendance.ts`. Kehadiran melekat pada profil peserta dalam sesi grup. | `test:groups`, `test:group-import`, `test:sk:member-db`, `test:sk:member-report` |
| Direktori keluarga dan akses akun | [Direktori keluarga](../modules/keluarga.md), [identitas dan peran](../modules/identitas.md), `src/family-directory/`, `src/app/admin/akun/` | `test:family:db`, `test:family:ui`, `test:portal`, `test:admin:ui` |
| Cuti, Sakit, dan Izin | [Cuti](../modules/cuti.md), [pengaturan HR](../modules/pengaturan-hr.md), `src/hr/`, `src/app/hr/`, `src/app/admin/hrd/` | `test:hr`, `test:hr:xlsx`, `test:hr:db`, `test:portal:hr-ui` |
| Agenda pribadi dan agenda Admin | [Kalender](../calendar.md), `src/calendar/events.ts`. Pertemuan calon SK masuk kalender. Sesi spontan anggota dicatat di modul absensi anggota. | `test:calendar:db` |

Untuk modul lain, lihat [peta modul](../../PETA_MODUL_EUNIKE.md). Pilih petunjuk sesuai rute dan peran pengguna. [Alur pengembangan](../development/workflow.md) dan [aturan sinkronisasi](../development/documentation-sync.md) menjelaskan cara mengubah kode dan memeriksa dokumentasi terhadap rilis sebelumnya.

## Perubahan pada paket ini

- Peta modul menautkan seluruh 19 panduan. Dokumen arsitektur, cakupan produk dan inventaris halaman kini mencakup Manajemen Grup, absensi anggota, serta Direktori Keluarga. Inventaris halaman mencantumkan 58 pola halaman. Pengujian dokumentasi mendeteksi panduan yang kehilangan tautan pada peta dan memeriksa tautan lokal pada changelog.
- Compose standar kini memakai nilai `APP_URL` dari lingkungan untuk membentuk tautan yang dikirim ke keluarga. Jika variabel kosong, nilai bawaannya `http://localhost:3003`. [Petunjuk operator](../operations/runbook.md).
- `check:local` menyertakan klasifikasi kehadiran dan ekspor Excel semester. Pengujian browser HR menelusuri halaman antrean sampai menemukan pengajuan uji atau mencapai halaman terakhir. Pada versi awal tes, 501 pengajuan pembanding dari tes integrasi menggeser pengajuan sintetis dari halaman pertama HRD. Setelah koreksi, HRD dapat menemukan pengajuan dan atasan di luar penugasan tetap ditolak pada basis uji yang sama.

## Verifikasi revisi

Instalasi menggunakan `npm ci --legacy-peer-deps`, Node.js 24.22.3 dan PostgreSQL 17.10 lokal. Pengujian browser menggunakan Chromium 158.0.8127.0 dan aplikasi dari build produksi Next.js 15.5.29. Fixture dan lampiran uji dibuat di lingkungan terisolasi.

| Pemeriksaan | Hasil |
|---|---|
| Dokumentasi terhadap hasil ekstraksi ZIP awal | `npm run check:docs -- --base-dir <root-sumber-awal>` lulus. Sebanyak 201 berkas kode, dua path HTTP dan 43 Server Actions cocok dengan indeks. Sidik buku PDF dan lima dokumen Word cocok dengan manifest. |
| Skema dan migrasi | `python3 tools/database_docs.py --check` lulus untuk 62 tabel, 514 kolom, dan 80 foreign key. Pada DB uji, simulasi, penerapan migrasi, pemeriksaan ulang, serta penerapan kedua berhasil. Master grup dapat diperiksa dan diimpor. |
| Pemeriksaan lokal dan build | `npm run check:local` lulus, termasuk typecheck dan 39 hasil tes untuk portal, CSV, HR serta laporan anggota. Build produksi berhasil. |
| Sinkronisasi dokumentasi | `node --test tests/docs/module-sync.test.mjs` lulus, 5 tes yang memeriksa perbandingan ZIP, Git, dan keadaan saat ini. |
| Integrasi PostgreSQL | 40 hasil lulus. HR 23, SK 5, kalender 1, grup 6, impor 1, keluarga 2, dan absensi/laporan anggota 2. |
| Fixture demo | 3 tes lulus pada DB uji terpisah. Seed dan tes berhasil diulang. |
| Alur browser | 9 hasil lulus pada lima suite, termasuk subtes keputusan SK. Mencakup keluarga, katalog/akun Admin, keputusan dan aktivasi SK, serta layanan HR di ponsel. |

Jumlah keseluruhan adalah **96 hasil tes lulus**, termasuk subtes yang dilaporkan Node. Pengulangan tes untuk verifikasi tidak dihitung lagi. Aplikasi, migrasi dan lockfile dibandingkan kembali dengan ZIP awal saat pengemasan.

## Batas verifikasi

Konfigurasi Compose standar diuji untuk nilai `APP_URL` khusus, kosong dan bawaan. Menjalankan image Docker, memulihkan data instalasi lama, serta UAT oleh operator yayasan tetap memerlukan lingkungan tujuan. Paket memuat dua templat konfigurasi. Database, akun operasional, dan lampiran nyata dikelola oleh instalasi masing-masing.

Ada satu temuan lama yang relevan bagi perubahan Pendaftaran SK. Halaman detail Admin membentuk tautan `/api/files/…` untuk bukti pembayaran. Handler tersebut belum ditemukan di sumber maupun manifest rute build ini. Pengunduhan dari instalasi yayasan masih perlu diuji, termasuk bila berkas dilayani oleh komponen di luar aplikasi. Rinciannya ada di [peta modul](../../PETA_MODUL_EUNIKE.md).
