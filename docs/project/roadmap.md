# Status pengembangan dan urutan keputusan

| Urutan usulan | Hasil yang dapat diterima | Ketergantungan dan batas |
|---|---|---|
| 1. Persiapan UAT | BPE dan HRD menjalankan skenario lintas peran pada staging. Pemulihan database dan dua volume dibuktikan lewat pembacaan satu berkas SK dan satu bukti HR. | Gunakan data sintetis atau sampel lama yang sudah dianonimkan, konfigurasi proxy/HTTPS dan matriks UAT yayasan. Simpan bukti terpisah dari hasil pengujian otomatis. |
| 2. Integritas dan privasi SK | Undangan keluarga, penayangan bukti, versi terbit dan pengisian serentak mempunyai aturan yang disetujui dan uji regresi. | Sepakati kompatibilitas token yang sudah diterbitkan, retensi, kewenangan unduh dan jejak audit. |
| 3. UAT Manajemen Grup | BPE menelusuri keanggotaan hasil aktivasi SK dengan data uji, lalu memeriksa dampak perpindahan anggota bersama pengurus. | UAT perpindahan, pengarsipan dan pelepasan pengurus terakhir mengikuti panduan Manajemen Grup. |
| 4. Pilihan modul berikutnya | Pemilik memilih satu alur yang dapat diuji, misalnya Event, evaluasi atau absensi pegawai. | Absensi calon SK memakai pasangan pendaftar. Absensi anggota memakai profil peserta per sesi grup. Absensi pegawai memerlukan identitas pegawai, definisi hari kerja dan keputusan koreksi. Payroll memerlukan spesifikasi tersendiri. |
| 5. Rilis terukur | Uji upgrade pada salinan rilis yang mewakili instalasi tujuan, restore dua volume, dan sign-off pemilik sebelum rollout. | Jadwal, data, infrastruktur dan otorisasi produksi tetap menjadi keputusan pemilik. |

Status saat ini tercantum di [peta modul](../../PETA_MODUL_EUNIKE.md). [Verifikasi portal dan kalender](../qa/portal-kalender.md) memisahkan hasil pengujian rilis dari UAT setempat. [Laporan klon awal](../01-project-audit/final-validation.md) memuat bukti pembanding sebelum perubahan portal. Tidak ada tanggal target atau komitmen bisnis baru yang diasumsikan.
