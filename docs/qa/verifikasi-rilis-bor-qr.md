# Verifikasi rilis Eunike · BOR, pertemuan QR dan pembatalan

12 Desember 2026. Paket ini disusun dari rilis `Eunike-SK-Absensi-Per-Tipe.zip`. Source awal dan migrasi 0000–0007 dipertahankan. ZIP berisi source aplikasi lengkap, migrasi, lockfile, tes, SOP, kamus data dan matriks UAT. Panduan instalasi mengikuti README dan runbook proyek.

## Alur operasional

- **BOR.** Super Admin memilih relasi peserta dan pengurus kelas di `/admin/bor`. Petugas yang mendapat penugasan dan masih mengurus sedikitnya satu grup sumber dapat membuka `/portal/bor`. Orang yang sama dapat tampil dua kali bila dua relasi grupnya dipilih. Menandai baris pertama hanya mengubah kehadiran di grup baris tersebut. Daftar pertemuan lama mempertahankan pesertanya.
- **Pertemuan QR.** Super Admin memilih satu tipe atau beberapa grup, tanggal, jam buka dan tutup WIB serta penghitungan semester di `/admin/pertemuan/qr`. PNG dapat ditampilkan atau diunduh. Scan menggunakan akun peserta. Pengurus bisa membuka sesi yang sama di Kehadiran untuk menandai anggota grupnya secara manual. Pengisian berulang mempertahankan satu fakta hadir. Status tidak hadir yang sudah ditetapkan pengurus memerlukan koreksi manual.
- **Satu grup per peserta QR.** Jika sasaran pertemuan memuat orang yang sama di dua grup, pembuatannya ditolak dan Admin dapat mengoreksi pilihan. Untuk KTB Kelompok, database juga membatasi satu keanggotaan atau kepengurusan aktif per profil pada grup aktif bertipe tersebut. Saat memilih seluruh tipe, daftar grup tanpa peserta yang dilewati tersedia di rincian. Pilihan grup tertentu yang kosong memberi kesempatan untuk memperbaiki sasaran.
- **Koreksi salah jadwal.** Di `/admin/pertemuan`, Super Admin mencari judul atau grup dan tanggal, memilih **Tinjau pembatalan**, meninjau jumlah peserta/kehadiran serta grup terdampak, kemudian mengisi alasan dan mengonfirmasi. Sesi mandiri dapat dibatalkan sendiri. Untuk QR/BOR semua sesi grup dalam satu pertemuan dibatalkan bersama. Pembatalan memblokir penulisan baru, menghentikan scan QR, dan mengeluarkan sesi dari agenda, laporan semester dan Excel. Identitas pembatal, waktu, alasan, roster dan pencatatan sebelumnya tetap dapat diaudit.
- **Ponsel.** Navigasi berurutan Home, Kalender, Scan QR, Pengumuman, Profil. Pemindai mendukung kamera dan pilihan gambar. Kamera memerlukan izin perangkat serta HTTPS pada situs yang diakses dari ponsel. Pengumuman mengikuti hak penerima. Kalender menampilkan satu agenda per pertemuan gabungan sesuai keanggotaan dan peran.

## Migrasi dan pemeriksaan sebelum pemasangan

`drizzle/0008_bor_qr_meetings.sql` membuat kelas dan penugasan BOR, induk pertemuan, relasi sumber roster serta kolom pembatalan. Sesi lama menggunakan data dan nomor urut semula. Jika database lama memiliki penempatan KTB Kelompok aktif ganda, migrasi berhenti dan transaksi dibatalkan. Operator dapat mengidentifikasi konflik dengan kueri di `docs/database/migrations.md`, memilih keanggotaan yang benar dan menjalankan migrasi kembali. Pembuatan kelas, pertemuan dan pembatalan memerlukan profil Super Admin yang tertaut agar audit mencatat pelakunya.

## Verifikasi pada salinan rilis

Semua perubahan database pengujian ditujukan ke PostgreSQL lokal berakhiran `_test`. Kredensial uji dan data uji runtime berada di luar paket. Uji HR dijalankan sebelum membuat akun untuk uji SK. Berikut hasil dari eksekusi yang selesai.

| Pemeriksaan | Hasil |
|---|---|
| Instalasi baru, peningkatan 0007 → 0008, pengulangan migrasi dan `db:check` | Lulus pada database sintetis. Pengujian migrasi khusus juga memverifikasi rollback jika ada KTB ganda dan membandingkan data sesi lama. |
| `npm run test:meetings:db` | 9/9 lulus. Termasuk isolasi pengurus, relasi BOR untuk profil yang sama, retry dan penulisan serentak, anggota/pengurus rangkap, grup kosong, konflik sasaran, pembatalan sesi mandiri/QR/BOR serta penghitungan laporan. |
| `npm run test:calendar:db` | 2/2 lulus. Cakupan agenda anggota, pengurus dan Admin diperiksa termasuk pencabutan penugasan dan pembatalan. |
| Regresi `test:sk:db`, `test:sk:member-db`, `test:groups`, `test:group-import` | 8/8, 4/4, 11/11 dan 1/1 lulus. Meliputi aktivasi keluarga lama/baru, penolakan KTB ganda dan perpindahan grup yang sah. |
| `npm run test:hr:db` | 26/26 lulus pada database uji pemasangan baru. |
| `npm run test:meetings:ui` | 2/2 lulus di Chromium. Admin membuat pertemuan/kelas, memeriksa sasaran dan membatalkan jadwal. Petugas BOR menandai satu dari dua relasi orang yang sama. Pemindai ponsel membaca QR PNG aktual melalui gambar dan kamera virtual. Pindaian ulang dan setelah pembatalan ikut diuji. |
| Regresi browser aktivasi keluarga, perpindahan tipe kelas dan beranda HR | Lulus. Mencakup konflik KTB pada formulir, unduhan laporan semester lama, navigasi lima tombol, dan pembatasan pengumuman. |
| `npm run check:local`, `npm run check:docs` berbasis perubahan, `python3 tools/database_docs.py --check`, `npm run build` | Lulus. Mencakup pemeriksaan TypeScript, tes unit, dokumentasi aksi/tautan/pemilik modul, konsistensi PDF, metadata skema, dan build produksi. |

**Lingkup verifikasi.** Tidak ada deployment lab atau produksi. Uji browser memakai Chromium dengan kamera virtual dan ukuran layar ponsel. UAT yayasan dan pengujian kamera fisik Android/iOS masih terbuka. Skenarionya tersedia di `docs/qa/bor-pertemuan-qr.md` dan `docs/dokumentasi-yayasan/06_Matriks_UAT.xlsx`.

## Perubahan terhadap source rilis absensi per tipe

39 berkas baru, 65 berkas diperbarui dan 0 berkas dihapus. Seluruh jalur relatif terhadap folder `superapp-Eunike/`.

### Berkas baru

- `docs/modules/pertemuan-qr.md`
- `docs/qa/bor-pertemuan-qr.md`
- `docs/qa/verifikasi-rilis-bor-qr.md`
- `drizzle/0008_bor_qr_meetings.sql`
- `drizzle/meta/0008_snapshot.json`
- `src/app/admin/bor/[id]/page.tsx`
- `src/app/admin/bor/actions.ts`
- `src/app/admin/bor/change-form.tsx`
- `src/app/admin/bor/page.tsx`
- `src/app/admin/pertemuan/actions.ts`
- `src/app/admin/pertemuan/cancel-form.tsx`
- `src/app/admin/pertemuan/page.tsx`
- `src/app/admin/pertemuan/qr/[id]/page.tsx`
- `src/app/admin/pertemuan/qr/actions.ts`
- `src/app/admin/pertemuan/qr/form.tsx`
- `src/app/admin/pertemuan/qr/page.tsx`
- `src/app/portal/absensi-anggota/qr-actions.ts`
- `src/app/portal/bor/[id]/page.tsx`
- `src/app/portal/bor/[id]/start-form.tsx`
- `src/app/portal/bor/actions.ts`
- `src/app/portal/bor/page.tsx`
- `src/app/portal/bor/sesi/[id]/page.tsx`
- `src/app/portal/bor/sesi/[id]/roster.tsx`
- `src/app/portal/pengumuman/page.tsx`
- `src/app/portal/scan-qr/page.tsx`
- `src/app/portal/scan-qr/scanner.tsx`
- `src/bor/eligibility.ts`
- `src/bor/service.ts`
- `src/lib/ktb-membership.ts`
- `src/member-attendance/meeting-admin.ts`
- `src/member-attendance/qr-meetings.ts`
- `tests/calendar/group-meetings.integration.ts`
- `tests/sk/bor-meeting.browser.ts`
- `tests/sk/bor-qr-migration.integration.ts`
- `tests/sk/bor.integration.ts`
- `tests/sk/ktb-exclusive.integration.ts`
- `tests/sk/meeting-cancellation.integration.ts`
- `tests/sk/meeting-scan.browser.ts`
- `tests/sk/qr-meeting.integration.ts`

### Berkas yang diperbarui

- `CHANGELOG.md`
- `PETA_MODUL_EUNIKE.md`
- `README.md`
- `docs/INDEX.md`
- `docs/api/server-actions.md`
- `docs/architecture/integrations.md`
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
- `docs/modules/event-bor.md`
- `docs/modules/group.md`
- `docs/modules/identitas.md`
- `docs/modules/kalender.md`
- `docs/operations/runbook.md`
- `docs/product/dependency-map.md`
- `docs/product/scope-and-acceptance.md`
- `docs/qa/implementasi-pedoman-admin.md`
- `docs/qa/strategy.md`
- `docs/reference/code-index.md`
- `docs/security/README.md`
- `docs/security/permissions.md`
- `docs/ui-ux/components.md`
- `docs/ui-ux/design-and-navigation.md`
- `docs/ui-ux/pages.md`
- `drizzle/meta/_journal.json`
- `package-lock.json`
- `package.json`
- `scripts/module-docs.json`
- `src/app/(user)/daftar-ulang/[token]/actions.ts`
- `src/app/(user)/daftar-ulang/[token]/group-form.tsx`
- `src/app/admin/daftar-ulang/activation-panel.tsx`
- `src/app/admin/home/page.tsx`
- `src/app/globals.css`
- `src/app/portal/absensi-anggota/[id]/page.tsx`
- `src/app/portal/absensi-anggota/page.tsx`
- `src/app/portal/absensi-anggota/start-form.tsx`
- `src/app/portal/page.tsx`
- `src/calendar/events.ts`
- `src/components/mobile-shell.tsx`
- `src/components/staff-navigation.tsx`
- `src/components/staff-shell.tsx`
- `src/db/schema.ts`
- `src/group-management/service.ts`
- `src/lib/member-attendance.ts`
- `src/lib/sk-activation.ts`
- `src/lib/sk-groups.ts`
- `src/member-attendance/report-data.ts`
- `tests/portal/hr.browser.ts`
- `tests/sk/activation.browser.ts`
- `tests/sk/activation.integration.ts`
- `tests/sk/group-management.integration.ts`
