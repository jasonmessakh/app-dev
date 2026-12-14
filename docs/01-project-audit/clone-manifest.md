# Manifest kloning

| Atribut | Nilai |
|---|---|
| Masukan | Eunike-SuperApp-2027(2).zip, root arsip Eunike-SuperApp-2027/ |
| SHA-256 arsip | b02125eb07f4c92cbe3d9fbe635f3abd62d80a804ef597c5f35925f4e03caea4 |
| Folder sumber dan tujuan | Eunike-SuperApp-2027/ dan ../superapp-ai-ready/ jika dihitung dari dalam folder sumber. |
| Metode | Validasi nama anggota, direktori induk dan tipe berkas, ekstraksi ke lokasi terpisah, pemeriksaan byte anggota, kemudian penyalinan ke direktori saudara baru. Verifikasi akhir mengulangi pembandingan ke ZIP awal. |
| Disalin | 200 berkas dari ZIP, termasuk aset, data demo sintetis, panduan yayasan, migrasi, snapshot, jurnal, lockfile, konfigurasi build dan lima suite. Lihat inventaris berkas untuk daftar individual. |
| Konfigurasi | .env.example berisi placeholder dan default lokal. Tidak ditemukan .env aktual, dump database, volume unggahan, direktori kunci, .git atau folder dependensi dalam arsip. Konfigurasi docker dan template dipertahankan. |
| Eksklusi sumber | Nol anggota ZIP dikeluarkan. node_modules, .next, cache TypeScript, data PostgreSQL, sesi browser, kredensial pengujian dan log mentah adalah hasil sesi kerja terpisah dan tidak disertakan dalam distribusi. |
| Riwayat versi | Masukan berupa snapshot ZIP tanpa metadata Git. Checkpoint historis tersimpan dalam dokumentasi asli. Tidak ada riwayat commit asal untuk dipulihkan. |
| Batas | Arsip merepresentasikan kode, konfigurasi dan dokumentasi. Data operasional, lampiran pengguna, kunci Android dan rahasia lingkungan dikelola oleh pemilik instalasi. |

Daftar [hash berkas sumber](original-file-inventory.md) dan [manifest kiriman](delivery-manifest.json) memungkinkan pemeriksaan setelah ekstraksi. Dari root clone, jalankan `python3 tools/verify_clone.py --original "/lokasi/Eunike-SuperApp-2027(2).zip"`. Tanpa opsi itu, alat memeriksa checksum berkas kiriman. Manifest dikecualikan dari hash dirinya sendiri. Pemeriksaan ini ditujukan untuk snapshot saat diterima, sebelum pengembangan lebih lanjut.
