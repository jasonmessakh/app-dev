# Eunike SuperApp 2027

## Tahap 0 · Pendaftaran Anak

[Ketentuan, pemetaan data dan hasil uji](docs/qa/tahap-0.md) · [Panduan BPE](docs/modules/aktivasi.md) · [Migrasi 0009](docs/database/migrations.md)

Keluarga lama membuka **Pendaftaran Anak** sesudah masuk ke portal Member. Satu pengajuan per periode dapat mencakup beberapa anak. Pengaju melanjutkan, pasangan memantau. Aktivasi mempertahankan akun, sandi dan grup pribadi orang tua. Sebelum menjalankan versi ini, terapkan migrasi melalui `npm run db:deploy` pada basis data tujuan yang sesuai.

**Koreksi izin oleh Atasan 1.** [Alur operator, contoh saldo minus dan rekap HRD](docs/qa/koreksi-izin-atasan.md).

Untuk mengembangkan ruang Admin, buka [buku panduan UI/UX Admin](docs/ui-ux/Pedoman_UI_UX_Admin.md), [edisi PDF](docs/ui-ux/Pedoman_UI_UX_Admin.pdf) atau [catatan implementasi dan pengujian](docs/qa/implementasi-pedoman-admin.md).

Revisi HR dan portal HP. [Aturan durasi, bobot laporan, navigasi berdasarkan peran, migrasi dan skenario uji](docs/qa/durasi-izin-dan-portal.md).

Paket testing lintas modul 2027 memakai database latihan baru. Lihat [panduan akun, pemasangan dan laporan](docs/DEMO_TESTING_2027.md).

[Serah terima pengembangan 10 Desember](docs/qa/baseline-admin-2026-12-10.md) mencatat versi sumber, perubahan paket ini, dan pengujian yang dijalankan. Untuk memperbarui fitur, temukan modulnya di [peta modul](PETA_MODUL_EUNIKE.md) dan ikuti [alur pengembangan](docs/development/workflow.md).

Lihat [rilis Beranda, Profil dan Direktori Keluarga](docs/qa/portal-profil-direktori.md) untuk perilaku terbaru, tujuan tombol menurut peran, panduan pengurutan Admin dan hasil verifikasi.

## Portal keluarga, layanan seluler dan administrasi

Keluarga calon SK memulai Visi Misi dari `/`. Anggota dan pegawai memakai satu akun. Pintu `/masuk/member` dan `/masuk/staff` membuka Home bermerek Eunike dengan layanan sesuai penugasan. Admin BPE, Admin HRD, dan Super Admin aplikasi memasuki ruang desktop melalui `/masuk/admin`. BPE bertugas untuk semua cabang SK dan mencatat kehadiran calon SK dari HP.

- [Panduan rilis, peran, aktivasi dan pembaruan Docker lokal](docs/CHECKPOINT_PORTAL_KALENDER.md)
- [Kalender pribadi dan admin serta kontrak modul terjadwal](docs/calendar.md)
- [Skenario uji akun baru, akun Staff lama, kalender dan portal](docs/qa/portal-kalender.md)
- [Pedoman merek yayasan](docs/brand/Brand.pdf)

Checkpoint [navigasi Admin](docs/CHECKPOINT_NAVIGASI_ADMIN.md), [data demo](docs/CHECKPOINT_DATA_DEMO.md), [dua template](docs/CHECKPOINT_DUA_TEMPLATE.md) dan [akun dan template](docs/CHECKPOINT_AKUN_DAN_TEMPLATE.md) merupakan riwayat Tahap 2–5.

## Mulai dari paket gabungan

Buka [AGENTS.md](AGENTS.md) untuk orientasi Codex. [Peta modul](PETA_MODUL_EUNIKE.md) memetakan fitur, tabel, dan usulan pengembangan. [Checkpoint SK](docs/CHECKPOINT_SK.md) menjelaskan perilaku Tahap 1. [Verifikasi rilis portal](docs/qa/portal-kalender.md) mencatat pengujian paket ini. [Verifikasi paket awal](docs/VERIFIKASI_PAKET.md) adalah catatan historis.

Untuk panduan pemakai dan operator, gunakan [daftar dokumen yayasan](docs/dokumentasi-yayasan/README.md) atau [buku panduan gabungan](docs/dokumentasi-yayasan/Dokumentasi_Eunike_SuperApp_2027.pdf). Gunakan folder utama ini untuk menjalankan aplikasi. Unggahan sumber Tahap 2 yang dipakai untuk rilis ini tidak menyertakan folder `docs/arsip/`. Riwayat pembanding yang tersedia ada di checkpoint dan catatan aplikasi asal.

Rilis portal dan kalender ini melanjutkan integrasi Pendaftaran SK dan Cuti, Izin & Sakit. Aplikasi memakai Next.js 15, React 19, TypeScript, Server Actions dan satu database PostgreSQL. SQL HR dari aplikasi asal bekerja dengan tabel `hr_*`, profil, peran, notifikasi, dan audit SuperApp.

**Untuk instalasi lokal yang sudah berisi data, mulai dari [pembaruan portal dan kalender](docs/CHECKPOINT_PORTAL_KALENDER.md) serta [panduan backup Docker Gordon](docs/RUNBOOK_INTEGRASI_HR.md).** Ekstrak ZIP ke folder terpisah. Panduan mencakup pemeriksaan migrasi, backup, pemindahan lampiran dari kontainer lama, pengujian, dan log hasil. Dokumen Tahap 1–2 disimpan sebagai riwayat desain.

| Halaman | Alamat lokal |
|---|---|
| Pendaftaran SK publik | http://localhost:3003/ |
| Masuk Member / Staff | http://localhost:3003/masuk/member atau http://localhost:3003/masuk/staff |
| Masuk Admin | http://localhost:3003/masuk/admin |
| Beranda, Kalender, Profil | `/portal`, `/kalender`, `/profil` |
| Kalender desktop | http://localhost:3003/admin/kalender |
| Cuti, Sakit, dan Izin di HP | http://localhost:3003/hr |
| Persetujuan tim di HP untuk Atasan 1 atau HRD | http://localhost:3003/hr/approval |
| Antrean dan rekap HRD | http://localhost:3003/admin/hrd |
| Direktori keluarga (baca, Super Admin) | `/admin/keluarga` · [Panduan](docs/modules/keluarga.md) |
| Akun dan peran lintas modul | http://localhost:3003/admin/akun |
| Pengaturan kebijakan cuti | http://localhost:3003/hr/admin/policy |

Dari kelompok **Staf**, pilih **Cuti** untuk melihat saldo, riwayat, statistik dan pemberitahuan akun sendiri. Pemeriksa berwenang dapat membuka **Persetujuan tim** dari halaman yang sama. [Alur layanan HR di HP](docs/modules/cuti.md#layanan-hr-di-hp).

## Aturan dari aplikasi Cuti

- Hanya Cuti Tahunan aktif pada instalasi awal. Superadmin mengatur tujuh jenis lainnya, kalender kerja, dan hak cuti per tahun/departemen.
- Karyawan melihat rincian tanggal kerja dan sumber kuota sebelum mengirim. Permohonan menunggu mencadangkan saldo. Persetujuan, penolakan, penarikan, dan pembatalan menghasilkan mutasi yang bisa ditelusuri.
- Atasan 1 menangani permohonan yang ditugaskan kepadanya. HRD dapat meninjau permohonan orang lain dengan alasan. Ketiadaan atasan mengalihkan pengajuan ke HRD aktif. Atasan 2 tersedia sebagai peran untuk pencatatan.
- Superadmin mengelola konfigurasi. Untuk mengajukan atau memutus permohonan, akun membutuhkan peran operasional dan data pegawai yang sesuai. Seorang pegawai yang juga anggota SK memakai profil yang sama.
- Cuti wajib mendukung pratinjau dan publikasi per departemen. Rekap HRD menampilkan pegawai menurut departemen, termasuk pegawai tanpa pengajuan. Setiap bulan memuat kolom Izin, Sakit dan Cuti. HRD dapat mengunduh rekap sesuai filter dalam format Excel. [Panduan rekap dan pengujian](docs/modules/cuti.md#rekap-bulanan-dan-ekspor-excel).
- Bukti PDF/JPG/PNG hingga 5 MiB disimpan di volume privat. Pemohon dan pemeriksa yang berwenang dapat mengunduhnya melalui halaman detail.
- Batas fitur v0.1.0 ada di [catatan aplikasi asal](docs/STATUS_ASAL_CUTI_v0.1.0.md). Evaluasi staf sudah memiliki tabel. Layanan Konseling, Event umum dan Keuangan penuh merupakan pekerjaan tersendiri. Kelas BOR kini tersedia melalui [alur presensi lintas grup](docs/modules/event-bor.md).

## Riwayat verifikasi

Hasil terkini ada di [verifikasi paket pengembangan](docs/qa/baseline-admin-2026-12-10.md). [Verifikasi rilis Admin](docs/qa/rilis-admin-2026-12-10.md) mencatat pemeriksaan saat direktori keluarga, filter akun dan katalog Admin diperbarui.

Pada rilis katalog grup tanggal 2 Desember 2026, pengujian impor, migrasi status, aktivasi keluarga pada PostgreSQL 17.10 dan formulir ponsel di Chromium 158 lulus. [Hasil uji master dan keanggotaan](docs/modules/group.md).

Pada rilis portal tanggal 1 Desember 2026, build produksi Next.js dan 50 pengujian otomatis lulus. Pengujian Chromium 140 pada server standalone memeriksa navigasi HP dan desktop, kalender, pembatasan akses, pergantian portal serta sandi pertama orang tua. Uji migrasi berulang dijalankan pada salinan data demo. Cakupan dan lingkungan ada di [hasil UAT portal](docs/qa/portal-kalender.md).

## Dokumentasi setiap perubahan

Selesaikan perubahan kode dan dokumen pemilik modul dalam revisi yang sama. Jika pengguna mendapat alur baru, perbarui SOP yayasan dan PDF gabungan. Jika pengelola mendapat peran, migrasi atau langkah pemasangan baru, perbarui matriks akses, kamus data, atau runbook yang terdampak. Catat bukti pengujian dan perubahan di changelog. Gunakan [aturan sinkronisasi](docs/development/documentation-sync.md) saat membandingkan rilis Git atau ZIP.

## Katalog grup daftar ulang SK

Paket memuat 31 tipe dan 114 grup dari master yayasan. Impor dilakukan terpisah sesudah migrasi. Sebelum memperbarui instalasi lama, periksa status keanggotaan dengan `npm run db:check`. Selesaikan status lama yang memerlukan pemetaan bersama BPE. Untuk urutan impor, hasil normalisasi dan daftar tipe per biodata, lihat [panduan Group](docs/modules/group.md).

## Pengembangan dan pengujian

Gunakan Node.js 24 dan PostgreSQL 17. Dengan `DATABASE_URL` yang menunjuk ke **database pengembangan**:

```sh
npm ci --legacy-peer-deps
npm run db:check
npm run db:deploy
npm run db:import:groups -- --check
npm run db:import:groups
npm run typecheck
npm run test:hr
npm run test:portal
npm run build
npm run dev
```

`db:check` menyimulasikan penerapan rilis awal dan mengembalikan transaksi. `db:deploy` menerapkan migrasi dan mengisi data awal. Riwayat migrasi rilis memakai schema `drizzle_eunike`. `db:expire` memindahkan saldo yang kedaluwarsa ke catatan hangus dan aman diulang. Penjadwalannya mengikuti lingkungan operasional yayasan.

Uji integrasi dijalankan pada database tes **baru**, bernama dengan akhiran `_test`. Arahkan `DATABASE_URL` ke database tersebut, jalankan `npm run db:deploy`, siapkan direktori sementara untuk `HR_PROOF_DIR`, lalu `npm run test:hr:db`. Uji menggunakan akun dan dokumen sintetis. Status verifikasi paket portal/kalender tersedia di [skenario dan hasil verifikasi](docs/qa/portal-kalender.md).

## Referensi pengembangan

Buka [indeks dokumentasi clone](docs/INDEX.md) untuk menelusuri modul, skema, rute dan hasil verifikasi. [Aturan agen](AGENTS.md) dan [alur pengembangan modul](docs/development/workflow.md) menjadi titik awal perubahan. Bukti perubahan dari arsip asal tersedia di [changelog](CHANGELOG.md) dan [perbandingan akhir](docs/01-project-audit/final-validation.md).

Gunakan [blueprint dokumentasi](docs/MASTER_DOCUMENTATION_BLUEPRINT.md) untuk memeriksa cakupan modul, hubungan kebutuhan dengan bukti uji, dan kriteria rilis.

## Rilis lokal Absensi Anggota SK

Baca [checkpoint 8 Desember 2026](docs/CHECKPOINT_ABSENSI_ANGGOTA.md) untuk alur pengurus, pengaturan Super Admin, laporan semester dan verifikasi.

## Manajemen Grup

Admin BPE dan Super Admin dapat mengelola keanggotaan di portal Admin. Super Admin juga mengelola katalog grup, tipe dan penugasan pengurus. Untuk migrasi, alur operator serta hasil verifikasi, baca [checkpoint Manajemen Grup](docs/CHECKPOINT_MANAJEMEN_GRUP.md) dan [panduan pengguna](docs/modules/group.md).

## Absensi keluarga SK

Super Admin mengatur kebijakan pada **Manajemen Grup → Tipe**. Untuk mencatat keluarga Balita, guru, atau kunjungan pendamping lain, lihat [panduan absensi dan laporan semester](docs/modules/absensi-anggota.md). [Migrasi 0007 dan data historis](docs/database/migrations.md) · [Pengujian dan penerimaan](docs/qa/absensi-keluarga.md).

## Pertemuan BOR dan pertemuan QR

Untuk presensi kelas lintas grup gunakan [Kelas BOR](docs/modules/event-bor.md). Untuk kegiatan massal yang mendukung pindai pribadi, baca [Pertemuan QR](docs/modules/pertemuan-qr.md). Panduan memuat penugasan, status per grup dan pembatalan salah pertemuan.
