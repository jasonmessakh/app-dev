# Checkpoint kerja • 1 Desember 2026

| Tahap | Bukti saat pemeriksaan |
|---|---|
| Pemeriksaan sumber | 200 anggota ZIP diperiksa terhadap byte hasil ekstraksi. Peta awal memisahkan 137 berkas src, 6 berkas drizzle, dan 5 suite uji. |
| Salinan terpisah | Folder baru superapp-ai-ready sejajar dengan Eunike-SuperApp-2027. |
| Baseline | Salinan kerja sementara dari sumber awal digunakan untuk instalasi dan pengujian terisolasi. |
| Baseline selesai | Lima suite, build dan smoke pada sumber awal direkam dalam baseline-verification.md. |
| Restrukturisasi | Dua route ekspor menggunakan serializer bersama. File sumber tidak dipindah atau dihapus. Lihat cleanup-report.md. |
| Referensi teknis | Inventaris modul dan sumber, ERD, kamus data, API, izin, antarmuka, operasi dan roadmap tersedia melalui docs/INDEX.md. |
| Tata kelola AI | Panduan utama, tujuh panduan lingkup sumber, 12 skill, templat dan alur modul tersedia di dalam repo. |
| Sinkronisasi dokumen | Pemeriksa kode, kontrak API serta generator/pemeriksa dokumen DB diuji dengan data aktual dan perubahan sengaja pada salinan sementara. |
| Verifikasi akhir | Build dan lima suite diulang pada clone. Perbandingan langsung dua CSV, uji browser alur SK, pemeriksaan checksum dan pengujian alat tercatat di final-validation.md. |
| Distribusi | Snapshot disusun dalam satu ZIP dengan root superapp-ai-ready. Manifest mencatat berkas lama, perubahan dan penambahan. |

**Keputusan.** Struktur router Next dan lapisan data SK/HR dipertahankan agar kontrak lama tetap berlaku. Ekstraksi serializer dibatasi pada dua ekspor SK yang kompatibel. Konfigurasi asli menjadi acuan. Pengujian menggunakan database dan berkas sintetis lokal.

**Tindak lanjut.** Mulai sesi pengembangan dari AGENTS.md dan docs/INDEX.md. Pekerjaan operasional yang terbuka mencakup uji data historis teranonimkan, Compose di host yang terisolasi, pemulihan backup dan UAT yayasan. Periksa kembali daftar ini apabila konfigurasi atau source berubah.
