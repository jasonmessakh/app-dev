# Laporan perbandingan sumber dan clone

**Keputusan rilis pengembangan.** Clone dapat digunakan untuk pengembangan lanjutan dan UAT. Kesetaraan fungsional terkonfirmasi untuk kasus yang dieksekusi dalam laporan ini. Penerapan di lingkungan yayasan masih memerlukan verifikasi operasional serta penerimaan pengguna.

| Bidang | Hasil | Pembuktian |
|---|---|---|
| Preservasi sumber | PASSED | Seluruh 200 jalur awal ada. 195 berkas identik. Lima yang berubah adalah README.md, AGENTS.md, package.json dan dua handler CSV. Seluruh tes asli, aset, DDL, skema, lockfile, konfigurasi runtime, seed, layout dan dokumen yayasan identik. |
| Build dan startup | PASSED, kedua versi | Instalasi dari lockfile, typecheck, Next standalone dan startup lokal. 40 entri manifest route build cocok termasuk satu entri internal Next.js. |
| Data dan migrasi | PASSED, PostgreSQL 17.9 lokal | db:check, db:deploy dan db:check pada DB baru, tes integrasi dan pengulangan demo seed. 57 tabel, 477 kolom dan 70 FK terdapat pada inventaris skema. |
| Regresi bawaan | PASSED, kedua versi | 41 hasil per versi pada lima suite, termasuk satu induk rangkaian HR. Tidak ada kegagalan atau skip. Dua kasus tes tambahan clone memeriksa serializer CSV. |
| Perubahan kode | PASSED | Kedua ekspor diuji dari build lama dan baru terhadap DB sintetis yang sama. Seluruh 7.794 byte rekap pendaftaran dan 1.374 byte absensi cocok. Pemeriksaan terpisah membandingkan 548 input per serializer. |
| Autentikasi, hak akses dan routing | PASSED untuk kasus terukur | Admin dan anggota login, mengganti sandi dan diarahkan menurut peran. Pemeriksaan mencakup guard tamu dan unduhan yang diizinkan/ditolak. Detail lingkungan termasuk syarat cookie ada pada laporan runtime. |
| Formulir SK | PASSED pada clone | Chromium mengirim Visi Misi, tiga cabang keputusan, isian orang tua dan referensi. SQL memverifikasi status, relasi, respons formulir serta jumlah anak, orang tua dan referensi per cabang. |
| Arsitektur, dokumentasi dan alat | PASSED untuk pemeriksaan otomatis | 37 pola halaman, dua HTTP GET, 36 ekspor aksi dan 411 pasangan impor lokal dalam indeks. Pemeriksaan dokumentasi, metadata skill, matriks FK, tes negatif pada salinan terpisah dan kontrak ekspor disertakan. |
| Integrasi eksternal | Ditelusuri dari kode | Tautan WhatsApp, PWA, penyimpanan berkas dan alur notifikasi didokumentasikan. Pengiriman pesan ke pihak luar dan pemasangan APK di telepon fisik tidak termasuk pengujian. |
| Infrastruktur dan pengguna akhir | BELUM DIUJI di lingkungan operasional | Image Compose/Alpine, proxy serta TLS aktual, upgrade dari data lama milik yayasan, pemulihan backup dan UAT perangkat/pengguna aktual. |

## Bukti rinci

- [Baseline sebelum restrukturisasi](baseline-verification.md) dan [perbandingan runtime serta digest ekspor](../qa/clone-runtime.md).
- [Pengujian browser formulir publik](../qa/public-workflow.md), [validasi indeks dan serializer](../qa/tooling-and-export-parity.md), dan [pemeriksaan dokumen API](../qa/api-doc-checks.md).
- [Manifest setiap berkas kiriman](delivery-manifest.json), [daftar perubahan](cleanup-report.md) dan [alasan mempertahankan arsitektur](../architecture/adr-001-preserve-runtime.md).

Untuk rilis berikutnya, gunakan [strategi QA](../qa/strategy.md) dan [runbook](../operations/runbook.md). Dokumen [temuan keamanan](original-security-analysis.md) mencatat antara lain data keluarga pada URL undangan, batas token formulir dan kewenangan ekspor massal. Perubahan kebijakan tersebut memerlukan keputusan produk dan pengujian kompatibilitas tersendiri.
