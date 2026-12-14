# Panduan pengembangan Eunike SuperApp

**Koreksi izin oleh Atasan 1.** [Alur operator, contoh saldo minus dan rekap HRD](qa/koreksi-izin-atasan.md).

Paket testing lintas modul 2027 memakai database latihan baru. Lihat [panduan akun, pemasangan dan laporan](DEMO_TESTING_2027.md).

**Antarmuka admin.** [Pedoman operasional dan contoh komponen](ui-ux/Pedoman_UI_UX_Admin.md) · [Buku panduan PDF](ui-ux/Pedoman_UI_UX_Admin.pdf) · [Cakupan dan pemeriksaan per rilis](qa/implementasi-pedoman-admin.md).

**Durasi izin dan portal.** [Laporan HR, menu Member dan kalender per peran](qa/durasi-izin-dan-portal.md).

**Rilis sebelumnya.** [Beranda, biodata, direktori keluarga dan pengurutan Admin](qa/portal-profil-direktori.md).

**Mulai dari [serah terima rilis Admin 10 Desember](qa/baseline-admin-2026-12-10.md)** untuk mengenali versi yang sedang dikembangkan dan memeriksa hasil pengujiannya.

**Riwayat portal dan kalender, 1 Desember 2026.** [Pintu masuk, kewenangan dan aktivasi akun](CHECKPOINT_PORTAL_KALENDER.md) · [Kalender lintas modul](calendar.md) · [UAT](qa/portal-kalender.md) · [Pedoman merek](brand/Brand.pdf).

Mulailah dari kebutuhan yang sedang ditangani. Untuk pengembangan fitur, pilih modul yang berdekatan dan baca sumber pada baris inventaris sebelum menentukan tabel atau jalur baru.

| Kebutuhan | Panduan dan berkas kerja |
|---|---|
| Memeriksa rekap HRD dan kolom Excel | [Panduan rekap, sumber data dan kriteria uji](modules/cuti.md#rekap-bulanan-dan-ekspor-excel) |
| Mengenali aplikasi dan teknologi | [Audit sistem awal](01-project-audit/original-project-analysis.md) dan [stack beserta versi terkunci](project/stack.md) |
| Menemukan fitur atau menyusun tiket | [Peta modul aktif](../PETA_MODUL_EUNIKE.md), [panduan per modul](modules/), [kalender](modules/kalender.md), [alur dan kriteria penerimaan](product/scope-and-acceptance.md), [hubungan modul](product/dependency-map.md) |
| Menelusuri pemanggil atau integrasi | [Arsitektur](architecture/system.md), [integrasi](architecture/integrations.md), [keputusan clone](architecture/adr-001-preserve-runtime.md), [indeks impor](reference/code-index.md) |
| Mengubah data | [Ikhtisar basis data](database/README.md), [kamus data](database/data-dictionary.md), [ERD](database/erd.md), [relasi](database/relationships.md), [migrasi](database/migrations.md) |
| Menelusuri HTTP atau mutasi formulir | [API](api/README.md), [OpenAPI JSON](api/openapi.json), [katalog Server Actions](api/server-actions.md) |
| Memastikan siapa dapat membaca dan menulis | [Kontrol keamanan dan audit](security/README.md), [matriks izin](security/permissions.md), [temuan prioritas](01-project-audit/original-security-analysis.md) |
| Mengubah antarmuka | [Pedoman Admin](ui-ux/Pedoman_UI_UX_Admin.md), [sitemap beserta layout](ui-ux/pages.md), [komponen](ui-ux/components.md), [desain dan navigasi](ui-ux/design-and-navigation.md) |
| Bekerja bersama Codex | [Panduan utama](../AGENTS.md), [alur pengembangan](development/workflow.md), [sinkronisasi dokumen](development/documentation-sync.md), [12 skill proyek](../.agents/skills/) |
| Menjalankan atau memeriksa rilis | [Runbook](operations/runbook.md), [strategi QA dan Definition of Done](qa/strategy.md), [hasil runtime](qa/clone-runtime.md), [uji formulir browser](qa/public-workflow.md) |
| Menilai hasil kloning | [Inventaris modul awal](01-project-audit/original-module-inventory.md), [laporan klon awal](01-project-audit/final-validation.md), [manifest](01-project-audit/clone-manifest.md), [restrukturisasi](01-project-audit/cleanup-report.md), [progres dan keputusan](01-project-audit/execution-progress.md) |
| Merencanakan pekerjaan berikutnya | [Utang teknis](01-project-audit/original-technical-debt.md), [roadmap](project/roadmap.md), [changelog](../CHANGELOG.md) |
| Membaca acuan yayasan | [Dokumen yayasan](dokumentasi-yayasan/) dan [panduan portal untuk tiap peran](CHECKPOINT_PORTAL_KALENDER.md) |

**Struktur proyek.** src/app memuat rute dan aksi, src/lib memuat perilaku SK dan sesi, src/forms memuat definisi formulir. src/hr menampung layanan HR dan komponennya, src/components menampung shell dan komponen lintas halaman. src/db dan drizzle mengatur skema, rilis dan seed. public berisi aset yang dilayani aplikasi. tests, scripts, tools dan templates dipakai saat pengembangan. Nama jalur asli selengkapnya ada pada [inventaris 200 berkas](01-project-audit/original-file-inventory.md).

[Absensi Anggota SK dan hasil verifikasi lokal](CHECKPOINT_ABSENSI_ANGGOTA.md).

[Manajemen Grup](modules/group.md) · [Checkpoint rilis dan hasil uji](CHECKPOINT_MANAJEMEN_GRUP.md).

[Direktori keluarga khusus Super Admin](modules/keluarga.md) · [Pengelolaan akun dan filter peran](modules/identitas.md).

[Laporan verifikasi rilis Admin 10 Desember 2026](qa/rilis-admin-2026-12-10.md).

[Kebijakan absensi keluarga dan tipe grup](modules/absensi-anggota.md) · [Pengaturan dan rekonsiliasi](modules/group.md) · [Kasus UAT SKA](qa/absensi-keluarga.md).

[Kelas BOR](modules/event-bor.md) · [Pertemuan massal dan pindai QR](modules/pertemuan-qr.md) · [UAT untuk kelas, QR, pembatalan dan KTB](qa/bor-pertemuan-qr.md).
