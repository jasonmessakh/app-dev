# Rilis Admin Eunike · 10 Desember 2026

## Hasil untuk pengguna

- **Akun dan peran.** Super Admin dapat memilih satu peran aplikasi untuk menyaring akun. Satu akun dapat ditemukan melalui setiap peran efektif yang dimilikinya. Tombol **Kelola akses** membuka seluruh pilihan peran akun tersebut. Setelah simpan, filter tetap berlaku dan halaman memberi keterangan jika akun keluar dari hasil. Data pegawai mengikuti izin HR yang sudah berlaku.
- **Grup.** Super Admin dapat membuat, membaca, mengubah, mengarsipkan dan mengaktifkan kembali grup. Konfirmasi arsip menjelaskan dampak terhadap pilihan daftar ulang dan sesi absensi yang sedang dikerjakan. Pengurus kehilangan akses portal untuk grup itu selama arsip. Catatan peserta dan laporan semester Admin tetap tersedia.
- **Tipe grup.** Super Admin dapat mengelola nama dan status tipe. Jumlah pemakaian membuka daftar grup bertipe itu. Penonaktifan membatasi pemilihan tipe baru, sementara grup lama mempertahankan klasifikasi dan status operasional masing-masing.
- **Direktori keluarga.** Dari pemilih modul Admin, Super Admin dapat mencari nama keluarga, berpindah halaman berisi maksimal 20 keluarga, lalu membuka anggota dan grup yang diikutinya. Nama profil dan peran keluarga juga tersedia untuk anak tanpa akun. Halaman memeriksa izin server sebelum kueri dan mencocokkan pasangan keluarga–profil. Status operasional grup ditampilkan terpisah dari status anggota. Pembuatan keluarga tetap melalui aktivasi SK.

## Data dan kompatibilitas

Tidak ada migrasi baru. SQL migrasi yang telah dirilis dan katalog master memiliki isi yang sama dengan arsip asal. Repositori tetap memakai guard, transaksi, aturan identitas, pembatasan pengurus dan mekanisme audit grup yang sudah ada. Direktori keluarga hanya memiliki halaman GET, tanpa action mutasi atau ekspor. Pengarsipan grup atau tipe mempertahankan profil, anggota, histori, acara, dan absensi. Label nama grup dalam laporan mengikuti nama saat ini, sedangkan nama peserta berasal dari catatan sesi.

Paket memuat source lengkap, lockfile, migrasi, konfigurasi *contoh*, dokumentasi teknis, buku SOP dan matriks UAT. Database pengujian dan fixture runtime yang dihasilkan saat verifikasi tidak disertakan.

## Verifikasi teknis

Verifikasi dilakukan pada salinan terpisah dari App.zip, menggunakan Node.js 24.22.3, PostgreSQL 17.10 lokal, aplikasi Next.js 15.5.29 dan data sintetis pada database baru berakhiran `_test`. Dependensi dipasang dengan `npm ci --legacy-peer-deps`. Migrasi rilis yang sudah ada diterapkan dengan `npm run db:deploy` setelah simulasi `npm run db:check`. Master grup dimuat dengan `npm run db:import:groups`. Uji database HR dijalankan sebelum fixture akun dan SK.

| Pemeriksaan | Hasil |
|---|---|
| `npm run check:docs -- --base-dir <direktori-proyek-asal>` | Lulus. Inventaris 2 path HTTP, 2 metode dan 43 Server Actions cocok. Indeks mencakup 201 file kode. Sidik lima dokumen Word dan PDF cocok. |
| `python3 tools/database_docs.py --check` | Lulus untuk 62 tabel, 514 kolom dan 80 foreign key. |
| `npm run check:local` | Lulus, termasuk typecheck, CSV (2), domain/laporan HR (12), Excel HR (3), serta portal dan filter akun (19). |
| `node --test tests/docs/module-sync.test.mjs` | 4 lulus. |
| `npm run test:hr:db` · `test:sk:db` · `test:calendar:db` | 23, 5 dan 1 lulus. |
| `npm run test:groups` · `npm run test:group-import` | 6 dan 1 lulus. Termasuk penolakan hapus berbasis referensi, pemulihan, histori, ekspor saat arsip dan impor ulang. |
| `tests/sk/member-attendance.integration.ts`, `member-report.integration.ts`, `member-report.test.ts` | 5 lulus via `node --import tsx --test --test-concurrency=1` dengan ketiga jalur tes. |
| `npm run test:family:db` | 2 lulus. Mencakup batas halaman, pencarian, proyeksi kolom, hubungan keluarga dan status tiap grup. |
| `npm run test:family:ui` | 1 skenario browser lulus pada build produksi. Mencakup ketiga URL, menu desktop/seluler, dua representasi Super Admin, role lain, pencabutan akses, sesi kedaluwarsa, akun nonaktif, wajib ganti sandi, pasangan keluarga–profil yang salah dan pemeriksaan data privat. |
| `npm run test:admin:ui` | 1 skenario browser lulus. Simpan akun multi-role saat tersaring, pertahankan role lain, tampilkan hasil setelah simpan, telusuri pemakai tipe, batalkan/konfirmasi arsip, dan tolak simpan dari formulir lama setelah role Admin dicabut. |
| `npm run typecheck` dan `npm run build` | Keduanya lulus. Build produksi memuat ketiga rute direktori dinamis. Tes browser menggunakan server standalone dari hasil build dan Chromium 158.0.8127.0. |
| `npm run test:sk:activation-ui` | 1 skenario browser lulus. Pengisian formulir keluarga dan aktivasi dari daftar ulang BPE tetap bekerja melalui jalur lama. |

Jumlah keseluruhan adalah **86 tes otomatis lulus** pada suite di atas, dihitung sekali per laporan pelaksana tes. Uji penerimaan operator di lingkungan yayasan belum dilakukan. Delapan skenario baru pada matriks UAT disediakan untuk mencatat hasil tersebut.

Saat penyiapan QA, cache paket offline dan executable Chromium bawaan tidak tersedia. Dependensi dipasang dari lockfile, lalu pengujian browser diulang menggunakan executable Chromium lokal yang berfungsi. Koneksi awal PostgreSQL dari proses terpisah juga tidak dapat menjangkau server uji. Instalasi, aplikasi dan seluruh tes database yang dilaporkan di atas kemudian dijalankan pada jaringan loopback yang sama. Tidak ada pengujian terhadap database demo atau produksi.

## Perbandingan berkas dengan App.zip

35 berkas diperbarui dan 12 berkas ditambahkan. Seluruh 392 berkas sumber awal tersedia dalam rilis.

### Ditambahkan

- `docs/modules/keluarga.md`
- `docs/qa/rilis-admin-2026-12-10.md`
- `src/app/admin/akun/role-filter.ts`
- `src/app/admin/keluarga/[familyId]/anggota/[profileId]/page.tsx`
- `src/app/admin/keluarga/[familyId]/page.tsx`
- `src/app/admin/keluarga/page.tsx`
- `src/family-directory/queries.ts`
- `tests/admin/catalog.browser.ts`
- `tests/family/directory.browser.ts`
- `tests/family/directory.integration.ts`
- `tests/family/test-database.ts`
- `tests/portal/account-filter.test.ts`

### Diperbarui

- `CHANGELOG.md`
- `PETA_MODUL_EUNIKE.md`
- `README.md`
- `docs/INDEX.md`
- `docs/MASTER_DOCUMENTATION_BLUEPRINT.md`
- `docs/api/README.md`
- `docs/api/server-actions.md`
- `docs/database/README.md`
- `docs/dokumentasi-yayasan/01_Spesifikasi_Kebutuhan.docx`
- `docs/dokumentasi-yayasan/02_Arsitektur_dan_Integrasi.docx`
- `docs/dokumentasi-yayasan/04_Panduan_Pengguna_dan_SOP.docx`
- `docs/dokumentasi-yayasan/06_Matriks_UAT.xlsx`
- `docs/dokumentasi-yayasan/Dokumentasi_Eunike_SuperApp_2027.pdf`
- `docs/dokumentasi-yayasan/README.md`
- `docs/dokumentasi-yayasan/pdf-sources.json`
- `docs/modules/absensi-anggota.md`
- `docs/modules/group.md`
- `docs/modules/identitas.md`
- `docs/qa/strategy.md`
- `docs/reference/code-index.md`
- `docs/security/permissions.md`
- `docs/ui-ux/design-and-navigation.md`
- `docs/ui-ux/pages.md`
- `package.json`
- `scripts/module-docs.json`
- `src/app/admin/akun/actions.ts`
- `src/app/admin/akun/page.tsx`
- `src/app/admin/group/[id]/page.tsx`
- `src/app/admin/group/page.tsx`
- `src/app/admin/group/tipe/page.tsx`
- `src/app/admin/home/page.tsx`
- `src/components/staff-navigation.tsx`
- `src/components/staff-shell.tsx`
- `tests/sk/group-import.integration.ts`
- `tests/sk/group-management.integration.ts`
