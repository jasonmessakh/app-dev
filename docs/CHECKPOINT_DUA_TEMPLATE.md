# Tahap 3 · Dua template Eunike

30 November 2026. Basis pengerjaan adalah root `Eunike-SuperApp-2027/` pada unggahan lengkap yang memuat `package.json`, checkpoint SK dan checkpoint akun Tahap 2.

## Kebutuhan dan keputusan

Yayasan meminta dua tampilan pada aplikasi gabungan. Template Eunike melayani keluarga, member dan non-member. Template Pendaftaran SK melayani pekerjaan internal. Satu akun tetap dapat memiliki beberapa penugasan. Pemilihan tampilan membaca hasil gabungan peran lama dan peran profil. Pemeriksaan izin untuk membaca data dan menjalankan aksi tetap dilakukan pada server.

| Situasi | Tujuan biasa | Tampilan dan perilaku |
|---|---|---|
| Keluarga tanpa sesi | `/` atau tautan formulir yang diterima | Logo horizontal Eunike, ungu utama #612E8F, magenta #DD188A, latar peach #FEECE2, judul Baloo dan isi Quicksand. Dua tab keluarga berisi alur aktif dan Bantuan. |
| Pengguna membuka login | `/login` | Tampilan Eunike. Satu formulir login untuk seluruh akun. |
| Akun aktif tanpa tugas SK atau HR yang dapat dibuka | `/portal` | Akun saya menampilkan nama dan email dari sesi, ganti kata sandi serta keluar. Berlaku bagi anggota maupun pemegang akun tanpa peran. Status keanggotaan keluarga tetap berasal dari data yayasan. |
| BPE, pewawancara, pegawai atau atasan HR, HRD | `/staf` | Pemilih layanan dan modul operasional memakai StaffShell. Petugas BPE dikenali dari peran portal karyawan atau kode profil admin_bpe. Penugasan HR dibaca dari kode profil HR. |
| Superadmin | `/admin/home` | StaffShell dengan sidebar putih mulai lebar 1024 px, header, kartu berbingkai, aksen biru dan tombol Menu di ponsel. Pengelolaan akses tetap di `/admin/akun`. |
| Akun anggota sekaligus petugas | Tujuan internal sesuai penugasan | Pengguna bisa membuka Akun saya dari header. Halaman ini dan penggantian sandi memakai template internal selama akun mempunyai penugasan internal yang aktif di portal. |
| Wajib mengganti sandi | `/password` | Tampil sesuai jenis akun. Menu layanan disembunyikan sampai sandi diperbarui. Setelah berhasil, sesi dicabut dan pengguna masuk kembali. |

Tujuan pada tabel berlaku untuk login biasa. Tautan menuju layanan tertentu tetap melewati pemeriksaan izin layanan itu. Non-member yang belum memiliki akun dapat menggunakan pendaftaran publik. Akun aktif tanpa penugasan memperoleh halaman identitas diri. Rilis ini tidak menerapkan pendaftaran akun mandiri, membuat peran non-member, atau memberikan akses ke data keluarga berdasarkan email login.

## Pemeriksaan source dan perbedaan dokumentasi

- Tahap 2 terkonfirmasi melalui halaman dan aksi `/admin/akun`, editor Data pegawai dengan ID akun, penjagaan server SK/HR, serta pemakaian StaffShell oleh admin SK, staf, wawancara dan HR.
- `docs/STATUS_ASAL_CUTI_v0.1.0.md` menyebut admin TailAdmin pada aplikasi lama. Paket Tahap 2 sudah memakai StaffShell untuk HR. Audit paket menemukan kumpulan ikon HR lokal, satu utilitas bayangan lama dan palet tambahan yang sudah tidak terpakai. Tahap 3 menghapus ikon dan palet itu serta mengganti utilitas bayangan. Pemeriksaan nama file, import, kelas, dependensi dan lockfile pada area aktif tidak menemukan rujukan TailAdmin. Tailwind CSS 4 tetap menjadi mesin CSS proyek.
- Lisensi MIT aplikasi asal di `docs/LICENSE-Cuti-TailAdmin.txt` dan catatan historis dipertahankan dalam dokumentasi. Tanpa arsip asal, asal-usul setiap baris dari dua aplikasi tidak dapat dibandingkan byte demi byte.
- Pada implementasi sebelum perubahan, anggota tanpa tugas diarahkan ke `/staf`, lalu ke login dengan pesan akses. Font merek sudah menjadi dependensi, tetapi halaman keluarga memakai font sistem. Wawancara masih memuat warna keluarga pada sebagian kontrol.
- Identitas merek diambil dari PNG di `public/brand/`, token pada `globals.css`, font lokal yang tercantum di lockfile, serta keterangan tipografi dalam dokumentasi arsitektur yayasan. Tidak ada dokumen khusus versi pedoman merek di ZIP.
- README awal dan checkpoint lama menyebut `docs/arsip/`. Folder tersebut tidak ada dalam unggahan yang menjadi dasar rilis ini. Kesembilan berkas dokumentasi yayasan dan kedua checkpoint awal tetap tersedia.

## Berkas yang berubah

| Berkas | Perubahan |
|---|---|
| `src/components/brand-shell.tsx` (baru), `src/app/globals.css` | Kerangka bermerek, logo, font lokal dan penghapusan palet sekunder yang tidak digunakan. |
| `src/app/(user)/layout.tsx`, `src/app/(user)/page.tsx` | Kerangka keluarga memakai BrandShell dan BottomNav yang sudah ada. Tautan masuk kini ditujukan kepada semua pemegang akun. |
| `src/app/(staff)/login/{actions.ts,layout.tsx,page.tsx}`, `src/lib/portal-roles.ts` | Login bersama dan tujuan pascalogin berdasarkan penugasan efektif. |
| `src/app/portal/page.tsx` (baru), `src/app/password/page.tsx` | Akun saya dan alur sandi mengikuti jenis sesi. |
| `src/components/staff-shell.tsx`, `src/app/(staff)/staf/{layout,page}.tsx` | Tautan Akun saya, penanganan sandi wajib, pemeriksaan penugasan serta pengalihan dari pintu staf. |
| `src/app/(staff)/wawancara/{layout,page}.tsx`, `src/app/(staff)/wawancara/[id]/page.tsx`, `src/components/answer-list.tsx` | Template SK, warna panel, input, tombol dan badge pada daftar/detail wawancara. |
| `src/app/hr/(portal)/page.tsx`, `src/hr/components/request-list.tsx` | Ringkasan saldo memakai Card dan tombol admin SK. Daftar pengajuan memakai utilitas bayangan standar. |
| `src/hr/components/{action-form,button,fields}.tsx` | Formulir sandi dapat memakai kontrol keluarga atau admin. Formulir HR memakai gaya admin secara bawaan. |
| `src/hr/icons/{arrow-right,box,calendar,check-circle,clock,index,layout-grid,table}.tsx` | Delapan berkas ikon/barrel lama dihapus setelah referensi halaman HR diganti. |
| `public/sw.js` | Cache statis diperbarui. Beranda publik disiapkan tanpa cookie agar cadangan luring tidak mengambil halaman pribadi akibat pengalihan sesi. |
| `package.json`, `tests/portal/session-home.test.ts` (baru) | Perintah uji dan 13 kasus regresi pemilihan portal dari peran lama, profil dan penugasan rangkap. |
| `AGENTS.md`, `README.md`, `PETA_MODUL_EUNIKE.md`, checkpoint ini | Panduan masuk sesi berikutnya, rute dan status modul. |

## Data dan kompatibilitas

Rilis ini memakai `auth_session → auth_account → profile` dan `profile_role` yang sudah ada. Tidak ada perubahan skema, migrasi, seed, aturan persetujuan, atau penulisan massal data lama. Formulir dan aktivasi keluarga SK tetap memakai implementasi Tahap 1. Pengaturan peran serta editor penugasan pegawai memakai implementasi Tahap 2.

## Verifikasi aktual sesi Tahap 3

Lingkungan lokal memakai Node.js 24.22.3, Next.js 15.5.29, PostgreSQL 17.9 dan Chromium headless. Data sintetis berada dalam database baru berakhiran `_test` dan direktori bukti sementara.

| Pemeriksaan | Hasil |
|---|---|
| `npm ci --legacy-peer-deps`, `npm run build`, `npm run typecheck` | Instalasi dan build produksi final berhasil. TypeScript lulus. Build pertama mendeteksi prop tambahan pada ekspor layout Next.js. Kedua layout rute kemudian memakai pembungkus yang hanya menerima children. |
| `npm run test:portal` dan `npm run test:hr` | 13 kasus portal dan 8 uji domain HR lulus. |
| `npm run db:deploy` → `npm run test:hr:db` → `npm run test:sk:db` | Migrasi dan seed tes berhasil. 16 subuji HR bersama uji induk lulus. Uji integrasi SK untuk keluarga baru, anak kedua, keputusan manual dan aktivasi serentak lulus. |
| Chromium 390 × 844 dan 1440 × 844 | Halaman publik utama, Visi Misi, Pendaftaran dan Bantuan memuat template Eunike serta dua tab. Logo dan font dapat dimuat. Login nyata diuji untuk anggota, akun tanpa peran, BPE, superadmin, anggota + pewawancara + pegawai HR, Atasan 1 dan HRD. |
| Template dan pembatasan layanan | Pada kedua ukuran, Akun saya, sandi, pendaftaran admin, direktori, kebijakan cuti, wawancara, portal cuti, pengajuan, riwayat, persetujuan dan HRD diperiksa sesuai akun uji. Tidak ada limpahan lebar dokumen di halaman yang diperiksa. Sidebar desktop tampil dan Menu ponsel berhasil membuka Akun & Peran. Anggota serta pengguna tanpa penugasan ditolak dari pengaturan HR. Akun selain superadmin yang diuji tidak dapat membuka direktori. |
| Ganti sandi wajib pada ponsel | Anggota dan pewawancara diarahkan ke `/password`, dapat memperbarui sandi, diminta login kembali dan dapat keluar. |

Semua hasil pada tabel di atas berasal dari sesi ini. Uji lokal Tahap 2 tercatat terpisah di `CHECKPOINT_AKUN_DAN_TEMPLATE.md`.

## Melanjutkan pengujian dan UAT

1. Masuk ke folder dengan `package.json`. Jalankan instalasi, TypeScript, `test:portal`, `test:hr` dan build. Untuk integrasi, pakai database tes baru dan ikuti urutan deploy → HR → SK di atas sebelum membuat akun untuk browser. Petunjuk lingkungan ada di README dan checkpoint SK.
2. Buka beranda keluarga pada ponsel dan desktop. Periksa logo, judul dan dua tab, kemudian masuk sebagai anggota biasa dan sebagai pemegang akun tanpa penugasan. Keduanya harus bisa melihat identitas sendiri dan mengganti sandi. Ulangi dengan akun gabungan anggota + pegawai untuk melihat layanan sesuai tugasnya.
3. Sebagai superadmin, buka Akun & Peran dari Menu ponsel, lalu Data pegawai pada baris akun yang sama. Sebagai BPE, buka Pendaftaran SK. Sebagai pegawai biasa, periksa akses cuti dan penolakan direktori. Uji tampilan serta navigasi dengan petugas yayasan dan catat penerimaannya di matriks UAT.
4. UAT yayasan, konfirmasi visual merek oleh yayasan serta deployment VPS masih terbuka. Pembandingan terhadap source pra-Tahap 1 memerlukan arsip asal. Group tetap rekomendasi yang menunggu keputusan pemilik produk.
