# Audit teknis Eunike SuperApp 2027

**Objek pemeriksaan.** Arsip Eunike-SuperApp-2027(2).zip memuat 200 berkas. Audit ini menggunakan kode aplikasi, definisi skema, migrasi, rute, komponen, tes dan konfigurasi dalam arsip. Catatan Tahap 1–5 dan dokumen yayasan memberi konteks keputusan pemilik. Hasil uji lama tidak dihitung sebagai bukti eksekusi baru. Untuk hasil eksekusi paket ini baca [baseline](baseline-verification.md) dan [validasi clone](final-validation.md).

## Hasil pemeriksaan

| Area | Temuan dan konsekuensi untuk pengembangan |
|---|---|
| Produk | Dua ranah dengan alur operasional adalah penerimaan Sahabat Kristus dan HR Cuti, Izin & Sakit. Keduanya berbagi akun dan identitas orang. Cakupan Group, Event, Konseling, evaluasi dan Keuangan berbeda-beda. Periksa baris status sebelum menulis fitur yang tergantung pada modul tersebut. |
| UI dan navigasi | 37 pola halaman dan 9 layout terdefinisi di src/app. Dua shell melayani keluarga dan pengguna internal. Pemilihan beranda mempertimbangkan kombinasi peran. Tautan maintenance tetap merupakan tujuan navigasi. |
| Backend | Halaman dan aksi server berada dalam proyek Next.js yang sama. Dua GET Route Handler menghasilkan ekspor SK, sedangkan 36 fungsi dari berkas berdirektif use server melayani formulir dan komponen. Laporan HR membuat CSV di browser. |
| Identitas dan izin | Cookie sesi berisi token acak, database menyimpan hash. Peran portal lama digabung dengan pemetaan profile_role. Operasi HR membaca profil/pegawai serta penugasan. Peran portal karyawan menunjuk petugas SK, sementara kode profil karyawan memberi kewenangan pegawai HR. |
| Persistensi | PostgreSQL menampung 57 tabel, 477 kolom dan 70 FK pada snapshot. Dua view dipasang melalui SQL tambahan. Instalasi mengadopsi dan memeriksa baseline, menangani tambahan yang dikenali, lalu menerapkan migrasi sesuai release.ts. |
| Integrasi | WhatsApp memakai tautan wa.me yang dibuka pengguna. Aplikasi menyimpan bukti SK dan HR di dua lokasi berbeda. Manifest PWA, service worker dan instruksi APK tersedia. Tidak ada artefak APK bertanda tangan dalam sumber. |
| Operasi | Build Next standalone dijalankan sebagai satu layanan web. Compose memisahkan PostgreSQL, migrasi dan web serta tiga volume persisten. Nama container dan volume eksplisit berarti dua instalasi di host yang sama perlu isolasi sebelum menjalankan Compose. |
| Pengujian | Lima suite bawaan memeriksa domain cuti, perutean beranda, integrasi HR, aktivasi SK dan fixture demo. Dua suite murni dapat berjalan tanpa PostgreSQL. Suite DB menggunakan data sintetis dan membutuhkan urutan persiapan tertentu. |
| Dokumen lama | 23 berkas ada di docs asli, termasuk sembilan artefak yayasan. Kamus data Excel, SOP, matriks UAT dan berita acara memiliki tujuan berbeda. Ketersediaan templat berita acara belum membuktikan penerimaan pemilik layanan. |
| Batas bukti | Konfigurasi server yayasan, kompatibilitas dengan seluruh variasi data historis, backup operator dan penerimaan pengguna memerlukan bukti dari lingkungan terkait. |

## Menelusuri bukti

- [Seluruh berkas, ukuran dan hash](original-file-inventory.md) dan [versi paket terkunci](../project/stack.md).
- [Modul dan fitur](original-module-inventory.md), [skenario penerimaan](../product/scope-and-acceptance.md) dan [dependensi bisnis](../product/dependency-map.md).
- [Arsitektur asli](original-architecture-analysis.md), [inventaris UI/UX](original-ui-ux-analysis.md) dan [peta impor kode aktif](../reference/code-index.md).
- [Basis data](original-database-inventory.md), [API](original-api-inventory.md), [keamanan](original-security-analysis.md) dan [utang teknis](original-technical-debt.md).
- [Manifest kloning](clone-manifest.md), [laporan perubahan](cleanup-report.md) dan [progres eksekusi](execution-progress.md).

CONFIRMED menandai fakta yang terbaca langsung atau hasil pemeriksaan tercatat. INFERRED memerlukan interpretasi. PROPOSED menyatakan usulan. UNKNOWN berarti bukti belum tersedia. NEEDS_CONFIRMATION menandai keputusan yang memerlukan pemilik proses. Status keberadaan sebuah fitur dan tingkat kepastian buktinya dicatat terpisah.
