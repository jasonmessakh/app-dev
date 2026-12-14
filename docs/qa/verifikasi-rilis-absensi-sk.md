# Verifikasi rilis absensi grup SK

**12 Desember 2026** · Source pembanding `app.zip` · SHA-256 `265948582f1972d11815de817b920bc5f7cc9808e53752301fae19eb6d0e6ef1`.

## Perilaku yang diserahkan

Di **Admin → Manajemen Grup → Tipe**, Super Admin dapat mengubah aturan untuk setiap tipe, termasuk tiga tipe SK resmi. UUID menentukan pengaturan awal. Kolom **Jenis peserta** menentukan konteks umum, kelas anak, atau keluarga. Opsi laporan menentukan anggota/anak saja, gabungan, atau terpisah. Sebagai contoh, Super Admin dapat mempertahankan pencatatan keluarga sambil memilih satu matriks Anak dan Guru. Grup tanpa tipe memakai roster anggota aktif. Admin BPE dapat membaca kebijakan dan laporan. Pengurus aktif mencatat kehadiran dalam lingkup grup yang ditugaskan.

Untuk menaikkan kelas, buka **Manajemen Grup → pilih grup → Pengaturan grup**, pilih tipe tujuan, lalu **Simpan grup**. ID grup, keanggotaan anak, dan riwayat pertemuan tetap tersambung. Sesi berikutnya mengambil kebijakan efektif tipe tujuan. Sesi yang sudah dibuka menggunakan snapshot asal ketika dilanjutkan atau diekspor. Dengan pengaturan awal, kelas Balita yang berpindah ke Anak Kecil menggunakan Anak dan Guru pada sesi baru. Nama serta kehadiran pendamping masih dapat dilihat pada sesi Balita semula.

Aktivasi menggunakan keluarga terverifikasi. Bila tipe pilihan anak mencatat pendamping, ayah/ibu yang tersedia mendapat penugasan di grup anak. Satu profil memiliki satu fakta presensi per sesi walau ditampilkan bersama beberapa saudara atau merangkap guru. Anak yang hadir tanpa ayah/ibu tercatat hadir dapat memiliki satu nama pendamping lain. Koreksi yang meniadakan kunjungan tersimpan perlu dikonfirmasi. Untuk keluarga yang sudah aktif sebelum rilis, gunakan **Rekonsiliasi pendamping** di halaman Tipe. Tinjau daftar per grup sebelum menerapkan. Anak dengan identitas keluarga ambigu tetap dapat dicatat kehadirannya dan ditandai untuk peninjauan.

## Hasil eksekusi lokal

Node.js 24.22.3, PostgreSQL 17.10, Next.js 15.5.29, dan Chromium 158.0.8127.0. Pengujian migrasi, seed sintetis, dan integrasi berjalan dalam klaster terisolasi dengan koneksi loopback. Nama basis aktual diperiksa terhadap URL dan akhiran `_test` sebelum tiap rangkaian. Uji integrasi HR dijalankan sebelum pembuatan akun uji SK pada basis bersama. Uji demo memakai basis latihan terpisah.

| Pemeriksaan | Hasil |
|---|---|
| Instalasi baru | `npm run db:deploy`, `npm run db:check` dan impor master berhasil pada basis uji kosong. |
| Peningkatan rilis | Instalasi dari source asli hingga 0006 yang sudah memiliki katalog berhasil dimigrasikan dengan `npm run db:migrate`. Penerapan kedua serta pemeriksaan berikutnya berhasil. SQL 0000–0006 identik dengan source asli. |
| `npm run test:sk:policy-migration` | 1 tes lulus. Memasukkan data sintetis sebelum 0007, membandingkan data lama, serta memeriksa keunikan dan relasi sesi, override tipe resmi, impor ulang, dan perpindahan tipe. |
| `npm run test:sk:db` | 8 tes lulus. Meliputi aktivasi baru/lama, rekonsiliasi, akun rangkap, satu orang tua, saudara, konflik status, pengiriman bersamaan, absensi calon, serta aktivasi setelah pengaturan awal Balita diubah. |
| `npm run test:sk:member-db` | 4 tes lulus. Meliputi pembekuan daftar, perubahan tipe, kunjungan bernama, koreksi dan versi, grup arsip, sesi lama, serta batas grup dan semester. |
| `npm run test:groups` dan `npm run test:group-import` | 10 + 1 tes lulus. Termasuk validasi hak, perubahan aturan resmi, versi lama, perpindahan grup, dan pemeliharaan riwayat. |
| `npm run test:calendar:db` dan `npm run test:family:db` | 1 + 4 tes lulus untuk kalender dan lingkup direktori keluarga. |
| `npm run test:hr:db` | 26 tes lulus pada instalasi baru dan pada jalur upgrade. |
| Fixture demo | Pada basis uji khusus berisi master, `npm run db:demo` berhasil dua kali. Seluruh 9 tes `npm run test:demo` lulus. |
| `npm run check:local` | Lulus. Memeriksa dokumen, typecheck, CSV calon SK, matriks serta XLSX anggota, domain/Excel HR, portal, dan pengurutan Admin. |
| Pemeriksaan dokumentasi | `npm run check:docs -- --base-dir <salinan-asli>` lulus, 225 berkas source dan 46 server action diperiksa. Lima tes sinkronisasi dokumen lulus. `python3 tools/database_docs.py --check` memvalidasi 67 tabel, 552 kolom dan 91 FK. Sidik buku PDF sesuai dengan lima naskah Word. |
| `npm run build` | Build produksi Next.js berhasil. Server standalone hasil build digunakan untuk tes browser. |
| Uji browser | `test:admin:ui`, `test:sk:class-ui`, dan `test:sk:activation-ui` lulus. Pada tampilan pengurus 390 × 844 dan Admin 1280 × 850, alur naik kelas mencatat kunjungan Balita, mengubah tipe lewat halaman Admin, membuka sesi Anak Kecil tanpa pendamping, membuka kembali sesi lama, dan mengunduh XLSX. Uji Admin juga mencoba menyimpan setelah peran dicabut. |

Percobaan awal memakai peluncur Chromium sistem yang tidak mempunyai biner. Uji diulang dengan Chromium 158. Satu fixture browser kemudian dilengkapi cookie pintu Admin yang memang diperlukan middleware. Seed demo juga sempat menolak basis yang telah berisi akun tes HR, sesuai prasyarat seed. Hasil pada tabel merupakan hasil eksekusi ulang pada lingkungan yang sesuai.

Pengujian menggunakan data sintetis. Penerimaan operator yayasan, distribusi data lama yang sebenarnya, pemasangan Docker di lokasi yayasan, dan deployment operasional belum diuji. Dua belas skenario UAT keluarga/kelas tersedia di `docs/dokumentasi-yayasan/06_Matriks_UAT.xlsx`.

## Isi paket

Arsip berisi source aplikasi, lockfile, skema, migrasi maju, tes, SOP, dan dokumentasi. Tidak ada basis data, dump, sesi login, sandi operasional, isi unggahan, hasil build, atau `node_modules`. Dua templat `.example` bawaan hanya berisi contoh konfigurasi dan kolom rahasia kosong. Sandi demo bersama yang sebelumnya tertulis di source dan dokumentasi telah dikeluarkan. Petunjuk untuk mendapatkan sandi privat bagi **pemasangan demo baru** berada di `docs/DEMO_TESTING_2027.md`. Perubahan ini tidak mereset hash sandi yang sudah tersimpan.

## Daftar berkas dibandingkan dengan app.zip

14 berkas baru, 68 diperbarui, 0 dihapus. Jalur relatif terhadap folder `superapp-Eunike/`.

### Berkas baru

- `docs/qa/absensi-keluarga.md`
- `docs/qa/verifikasi-rilis-absensi-sk.md`
- `drizzle/0007_sk_attendance_policy.sql`
- `drizzle/meta/0007_snapshot.json`
- `src/app/admin/group/tipe/policy-fields.tsx`
- `src/app/admin/group/tipe/rekonsiliasi/actions.ts`
- `src/app/admin/group/tipe/rekonsiliasi/page.tsx`
- `src/group-management/companions.ts`
- `src/group-management/family-roster.ts`
- `tests/sk/attendance-family-roster.integration.ts`
- `tests/sk/attendance-policy-migration.integration.ts`
- `tests/sk/class-type.browser.ts`
- `tests/sk/companions.integration.ts`
- `tests/sk/official-policy-fixture.ts`

### Berkas diperbarui

- `CHANGELOG.md`
- `PETA_MODUL_EUNIKE.md`
- `README.md`
- `docs/DEMO_TESTING_2027.md`
- `docs/INDEX.md`
- `docs/api/server-actions.md`
- `docs/calendar.md`
- `docs/database/README.md`
- `docs/database/data-dictionary.md`
- `docs/database/erd.md`
- `docs/database/migrations.md`
- `docs/database/relationships.md`
- `docs/dokumentasi-yayasan/01_Spesifikasi_Kebutuhan.docx`
- `docs/dokumentasi-yayasan/02_Arsitektur_dan_Integrasi.docx`
- `docs/dokumentasi-yayasan/03_Kamus_Data.xlsx`
- `docs/dokumentasi-yayasan/04_Panduan_Pengguna_dan_SOP.docx`
- `docs/dokumentasi-yayasan/05_Runbook_Docker.docx`
- `docs/dokumentasi-yayasan/06_Matriks_UAT.xlsx`
- `docs/dokumentasi-yayasan/Dokumentasi_Eunike_SuperApp_2027.pdf`
- `docs/dokumentasi-yayasan/README.md`
- `docs/dokumentasi-yayasan/pdf-sources.json`
- `docs/modules/absensi-anggota.md`
- `docs/modules/aktivasi.md`
- `docs/modules/group.md`
- `docs/operations/runbook.md`
- `docs/product/dependency-map.md`
- `docs/product/scope-and-acceptance.md`
- `docs/qa/implementasi-pedoman-admin.md`
- `docs/qa/strategy.md`
- `docs/reference/code-index.md`
- `docs/security/permissions.md`
- `docs/ui-ux/components.md`
- `docs/ui-ux/pages.md`
- `drizzle/meta/_journal.json`
- `package.json`
- `src/app/admin/absensi-anggota/export-button.tsx`
- `src/app/admin/absensi-anggota/page.tsx`
- `src/app/admin/daftar-ulang/activation-panel.tsx`
- `src/app/admin/group/[id]/page.tsx`
- `src/app/admin/group/actions.ts`
- `src/app/admin/group/tipe/page.tsx`
- `src/app/portal/absensi-anggota/[id]/page.tsx`
- `src/app/portal/absensi-anggota/actions.ts`
- `src/app/portal/absensi-anggota/attendance.module.css`
- `src/app/portal/absensi-anggota/display.ts`
- `src/app/portal/absensi-anggota/page.tsx`
- `src/app/portal/absensi-anggota/roster.tsx`
- `src/db/demo/admin.ts`
- `src/db/demo/employees.ts`
- `src/db/demo/fixtures.ts`
- `src/db/demo/groups.ts`
- `src/db/schema.ts`
- `src/group-management/queries.ts`
- `src/group-management/service.ts`
- `src/lib/member-attendance.ts`
- `src/lib/member-provisioning.ts`
- `src/lib/sk-activation.ts`
- `src/member-attendance/report-data.ts`
- `src/member-attendance/report-xlsx.ts`
- `src/member-attendance/report.ts`
- `tests/admin/catalog.browser.ts`
- `tests/demo/expanded.integration.ts`
- `tests/demo/fixtures.integration.ts`
- `tests/sk/activation.browser.ts`
- `tests/sk/activation.integration.ts`
- `tests/sk/group-management.integration.ts`
- `tests/sk/member-report.integration.ts`
- `tests/sk/member-report.test.ts`
