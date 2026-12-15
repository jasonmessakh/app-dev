# Dokumentasi operasional Yayasan Eunike

## Edisi 15 Desember 2026

[Catatan Tahap 0](../qa/tahap-0.md) menjelaskan pengajuan keluarga lama di portal Member. Spesifikasi 01, arsitektur 02, SOP 04 dan buku PDF telah diselaraskan. Kamus 03 mencatat migrasi 0009. Matriks 06 memuat 113 skenario, termasuk UAT-SK0-01 sampai UAT-SK0-07. Penguji yayasan mengisi hasil, bukti dan tanggal uji lokal. Hasil otomatis disimpan terpisah.

Edisi 11 Desember 2026 mencakup Beranda Member dan Staf, pembaruan biodata dan foto pribadi, direktori keluarga dengan rincian profil khusus Super Admin, pengurutan daftar Admin, Manajemen Grup serta alur Cuti, Sakit, dan Izin di HP, penarikan permohonan Menunggu dan antrean Atasan 1 atau HRD. Pada desktop, HRD dapat membaca rekap bulanan dan mengunduh satu lembar Excel yang merinci izin, sakit dan cuti. Panduan ini juga mencakup katalog grup SK, daftar ulang per biodata, status keanggotaan, portal Member, Staff dan Admin, layanan cuti dan kalender lintas modul. [Buku panduan gabungan](Dokumentasi_Eunike_SuperApp_2027.pdf) menyediakan versi baca. Gunakan berkas Word dan Excel berikut untuk pembaruan, pengujian penerimaan dan serah terima.

| Berkas | Pemakai dan kegunaan |
|---|---|
| [01 Spesifikasi kebutuhan](01_Spesifikasi_Kebutuhan.docx) | Pemilik proses memeriksa cakupan modul, peran dan perilaku yang diharapkan. |
| [02 Arsitektur dan integrasi](02_Arsitektur_dan_Integrasi.docx) | Tim teknis menelusuri hubungan akun, profil, penugasan, dan sumber agenda. |
| [03 Kamus data](03_Kamus_Data.xlsx) | Pengembang dan pengelola data mencari definisi tabel dan atribut. Bandingkan perubahan skema dengan [kamus dari migrasi](../database/data-dictionary.md). |
| [04 Panduan pengguna dan SOP](04_Panduan_Pengguna_dan_SOP.docx) | BPE, HRD, pegawai dan anggota mengikuti alur kerja sesuai peran. |
| [05 Runbook Docker](05_Runbook_Docker.docx) dan [05a Perintah Docker Gordon](05a_Perintah_Docker_Gordon.md) | Operator memperbarui instalasi dengan database dan volume yang sudah dipakai. |
| [06 Matriks UAT](06_Matriks_UAT.xlsx) | Penguji mencatat hasil penerimaan di lingkungan yayasan. [Bukti teknis rilis](../qa/portal-kalender.md) menjadi acuan terpisah. |
| [07 Berita acara serah terima](07_Berita_Acara_Serah_Terima.docx) | Pemilik proses mencatat keputusan setelah UAT. Tanda tangan dan tanggal diisi oleh pihak yang berwenang. |

## Memperbarui edisi

Untuk perubahan fitur, sunting dokumen Word yang membahas fitur tersebut dan perbarui versi PDF gabungan dari sumber terbaru. Untuk perubahan data atau kriteria penerimaan, perbarui lembar Excel yang terkait. Periksa muatan edisi aktif terhadap [peta modul](../../PETA_MODUL_EUNIKE.md) dan [aturan sinkronisasi](../development/documentation-sync.md). Simpan dokumen yang sudah disahkan secara terpisah dari formulir kosong yang ikut didistribusikan.

Dari direktori utama aplikasi, terbitkan PDF dengan `python3 tools/build_foundation_pdf.py --edition 2026-12-03`. Ganti tanggal contoh dengan tanggal edisi yang akan dibagikan. Perintah ini memakai Python 3, PyMuPDF dan LibreOffice Writer. Buku memuat naskah 01, 02, 04, 05 dan 07. Kamus data, matriks UAT dan perintah Gordon tetap tersedia di paket sumber. Perintah `npm run check:docs` memeriksa sidik berkas Word dan PDF terhadap catatan penerbitan.

Pembaruan lokal 8 Desember 2026 menambahkan pencatatan anggota, pengaturan pesan dan alasan, laporan semester serta daftar agenda satu bulan. [Checkpoint implementasi](../CHECKPOINT_ABSENSI_ANGGOTA.md).

Edisi 9 Desember 2026 menambahkan SOP Manajemen Grup, cakupan peran, prosedur perubahan penugasan, dampak pada absensi, entri kamus data serta skenario UAT grup. [Checkpoint Manajemen Grup](../CHECKPOINT_MANAJEMEN_GRUP.md).

Edisi 10 Desember 2026 menambahkan petunjuk filter peran akun, penelusuran keluarga oleh Super Admin dan dampak pengarsipan grup pada sesi pengurus. Matriks UAT memuat ADM-01 hingga ADM-09 untuk administrasi, IDN-04 dan IDN-05 untuk Beranda serta PRF-01 hingga PRF-03 untuk biodata dan foto. Hasil penerimaan diisi oleh penguji yayasan.

Edisi 11 Desember 2026 memperbarui spesifikasi, arsitektur dan SOP untuk pilihan durasi pengajuan HR, satu izin aktif per pegawai dan tanggal, bobot laporan, pintasan Absensi calon SK dan tag kalender sesuai peran. Kamus data mendokumentasikan migrasi 0005. Lembar Skenario menambahkan UAT-HR-D1 sampai UAT-HR-D4 serta UAT-KAL-T1. Lihat [perilaku dan langkah verifikasi rilis](../qa/durasi-izin-dan-portal.md).

Revisi koreksi izin oleh Atasan 1 memuat aturan perubahan izin 2/4 jam, riwayat keputusan, pelunasan saldo minus dan angka rekap berdasarkan tanggal kejadian. Lihat [panduan koreksi](../qa/koreksi-izin-atasan.md) serta skenario UAT-HR-K1 sampai UAT-HR-K4 pada buku kerja penerimaan.

Edisi 12 Desember 2026 menambahkan konfigurasi absensi tiap tipe grup, pembacaan keluarga Balita, pencatatan guru dan tamu, serta perlakuan atas sesi lama dan penempatan orang tua. Gunakan skenario UAT-SKA-01 sampai UAT-SKA-12 pada lembar Skenario dan kamus data untuk memeriksa migrasi 0007. Penguji yayasan mengisi hasil aktual setelah menjalankan setiap skenario.

Edisi pertemuan BOR dan QR memperbarui spesifikasi, arsitektur, SOP dan runbook. Kamus data mengikuti migrasi 0008. Pada matriks UAT, periksa kasus BOR, QR, MTG, KTB dan NAV-QR. Catat bukti penerimaan pada akun uji yayasan.
