# Koreksi izin per jam menjadi cuti

## Panduan untuk Atasan 1

Gunakan koreksi ketika waktu izin yang terpakai melebihi izin pribadi 2 atau 4 jam yang sudah Anda setujui. Pada atau sesudah tanggal izin, buka **Persetujuan tim → Riwayat penugasan saya** dari halaman Cuti. Buka rincian permohonan bawahan dan pilih **Koreksi permohonan**. Pilih jenis cuti yang memotong saldo bebas, lalu pilih setengah hari pagi, setengah hari siang, atau sehari penuh sesuai durasi aktual dan pilihan yang tersedia. Tuliskan alasan perubahan, periksa potongan beserta saldo setelah koreksi, lalu simpan.

Sistem mempertahankan nomor permohonan, tanggal kejadian dan status **Disetujui**. Pegawai memperoleh pemberitahuan. Pada rincian, pegawai dan HRD dapat menelusuri durasi sebelum dan sesudah koreksi, petugas, waktu serta alasan. Atasan 1 memilih durasi berdasarkan keadaan sebenarnya. Lamanya keterlambatan sendiri tidak menentukan pilihan setengah hari atau sehari penuh.

## Membaca saldo dan laporan

Contoh berikut memakai satu kejadian pada 10 Desember dan saldo awal 0,5 hari.

| Peristiwa | Saldo cuti tersedia | Catatan |
|---|---:|---|
| Izin 2 jam disetujui | 0,5 hari | Tanggal 10 Desember menyumbang satu izin. |
| Atasan mengoreksi menjadi cuti setengah hari | 0 hari | Rekap 10 Desember mencatat 0,5 hari cuti. |
| Atasan mengoreksi lagi menjadi sehari penuh | −0,5 hari | Tambahan potongan 0,5 hari. Rekap 10 Desember mencatat satu hari cuti. |
| Jatah tahunan berikutnya sebesar 12 hari mulai berlaku | 11,5 hari | Sebanyak 0,5 hari melunasi kekurangan. Rekap tetap menghitung kejadian 10 Desember sekali. |

Tanggal pencatatan koreksi dan tanggal kejadian dapat berbeda. HRD menggunakan tanggal kejadian untuk rekap serta ekspor Excel. Jika kuota tahun berikutnya terbit lebih awal, pegawai baru dapat memakainya saat periodenya mulai. Kekurangan yang belum lunas dibawa ke pemberian berikutnya. Penerbitan ulang kebijakan dengan kuota yang sama menghasilkan saldo yang sama.

## Persiapan oleh Super Admin

Buka **Pengaturan Cuti → Jenis pengajuan**. Periksa jenis berkategori Cuti yang akan dipakai sebagai tujuan. Aktifkan jenisnya, potongan saldo cuti bebas, dan durasi setengah hari atau sehari penuh yang diizinkan yayasan. Izin asal 2 atau 4 jam tetap bebas potongan sampai dikoreksi. Permohonan cuti biasa mengikuti pemeriksaan saldo cukup. Hanya koreksi oleh atasan yang berhak dapat menimbulkan saldo minus.

## Pemeriksaan penerimaan

Gunakan satu atasan, satu pegawai dan satu pengajuan sintetis. Simpan contoh pada tabel di atas. Periksa detail dari kedua akun, pemberitahuan pegawai, angka bulanan HRD dan Excel. Ulangi dengan akun atasan lain. Uji pembatalan melalui alur yang diizinkan serta pengiriman koreksi yang sama dari dua tab. Cocokkan saldo sebelum dan sesudah penerbitan kuota berikutnya. Catat hasil dan bukti pada [matriks UAT yayasan](../dokumentasi-yayasan/06_Matriks_UAT.xlsx).

Panduan teknis tersedia di [modul Cuti](../modules/cuti.md), [pengaturan HR](../modules/pengaturan-hr.md) dan [migrasi basis data](../database/migrations.md).

## Bukti teknis rilis lokal

- PostgreSQL uji menerima migrasi 0006 pada instalasi kosong dan basis data 0005 yang berisi 521 permohonan. Perbandingan jumlah dan sidik isi pada enam tabel yang telah ada mencakup permohonan, hari laporan, keputusan, pemberian kuota, ledger dan alokasi. Hasil sebelum dan sesudah peningkatan identik. Penerapan ulang migrasi berhasil.
- `npm run test:hr:correction` lulus 9/9 pengujian Node, termasuk skenario pembatalan, izin H4 tanpa kuota, pembatasan akses, hari libur, simpan bersamaan, Excel, utang lintas masa berlaku dan kuota yang hanya melunasi sebagian kekurangan. `npm run test:hr:db` lulus 26/26 pengujian regresi.
- Build produksi Next.js berhasil. Dalam Chromium, `npm run test:hr:correction:ui` lulus 1/1. Atasan menyetujui izin 2 jam, membukanya dari riwayat tim dan mengoreksi menjadi cuti sehari penuh. Pratinjau serta beranda pegawai menunjukkan saldo −0,5 hari. Pegawai melihat alasan koreksi di riwayat dan hanya memiliki akses baca. Basis data menyimpan satu hari pada tanggal kejadian untuk permohonan yang sama. Pengujian regresi portal HR di Chromium (`npm run test:portal:hr-ui`) juga lulus 1/1.
- `python3 tools/database_docs.py --check` memeriksa 64 tabel, 533 kolom dan 85 relasi kunci asing. `npm run check:docs` memeriksa rute dan aksi, kepemilikan dokumentasi, tautan serta sidik lima sumber Word dan PDF yayasan.
