# Validasi independen indeks kode dan ekspor CSV

**Hasil pada clone.** Pemeriksaan ini menggunakan Node 24.22.3, skrip validasi clone dan dua callback `cell` yang diekstrak langsung dari arsip asal. Data uji sintetis. Sumber aplikasi dan basis data tidak diubah selama pemeriksaan ini.

| Pemeriksaan | Cara uji | Hasil teramati |
|---|---|---|
| Indeks proyek | `node scripts/check-docs.mjs`, dari salinan clone yang telah dilengkapi indeks. | Lulus, kode keluar 0. |
| Impor lokal | Parse ulang setiap file TS/TSX dengan TypeScript AST. Ambil import, re-export dan dynamic import berliteralkan string, resolusi relatif serta alias `@/`, bandingkan set hasil per file terhadap tabel yang dihasilkan. | 137 berkas, 411 pasangan berkas–target unik di dalam masing-masing sumber. Semua cocok. Indeks memuat 39 entri URL yang terdiri atas 37 halaman dan dua handler. |
| Regenerasi dan drift | Pada fixture sementara dengan tiga berkas dan satu rute berkelompok, buat indeks dengan `--write`, cek kembali, ubah URL di indeks, periksa, lalu regenerasi. | Tiga operasi bersih/penulisan keluar 0. Versi stale ditolak dengan kode 1. Entri rute menjadi `/example`. |
| Impor, tautan dan skill | Tambahkan impor relatif yang tidak ada, tautan lokal yang rusak, serta nama skill yang berbeda dari nama folder, secara terpisah. Sertakan tautan valid menuju folder dengan tanda kurung. | Ketiga fixture negatif ditolak dengan diagnostik yang sesuai. Tautan valid lolos. |
| Sinkronisasi berbasis Git | Pada Git repo sementara, commit baseline lalu ubah `src/lib/auth.ts`. Jalankan `--base HEAD`, tambah dokumen keamanan, ulangi, kemudian tambah dokumen modul dan ulangi lagi. | Perubahan awal memerlukan dokumen keamanan dan modul. Dengan hanya dokumen keamanan masih gagal. Setelah keduanya tersedia, kode keluar 0. |
| Sel CSV pendaftaran | Bandingkan callback asli terhadap `registrationCsvCell` menggunakan byte UTF-8 atau tipe exception. | Seluruh 548 kasus cocok. Tanggal valid diformat sampai menit dalam UTC, tanggal invalid melempar RangeError pada kedua versi. |
| Sel CSV absensi | Bandingkan callback asli terhadap `skCsvCell` dengan data yang sama. | Seluruh 548 kasus cocok, termasuk konversi tanggal yang mengikuti String(value). |
| Komposisi kedua respons | Tinjau diff `src/app/admin/export/route.ts` dan `src/app/admin/absensi/export/route.ts` terhadap sumber ZIP. | Perubahan berupa import helper, penghapusan callback lokal, serta penggantian fungsi pemetaan sel. Guard, query, pemilihan kolom, urutan, BOM, pemisah baris, nama file dan header tetap sama secara tekstual. |

**Cakupan sampel CSV.** Setiap callback menerima 36 kasus bernama dan 512 kombinasi tiga karakter dari alfabet delapan simbol, termasuk tanda kutip, koma, titik koma, CR, LF, spasi, teks biasa dan Unicode. Kasus bernama mencakup null/undefined, angka/bukan angka, boolean, string mirip formula, objek, larik serta tanggal valid/invalid. Perbandingan mencatat byte hasil atau nama exception. String mirip formula mempertahankan perilaku formatter versi asal. Pengujian diferensial ini mengukur serialisasi dan tidak memerlukan login pengguna atau DB berjalan.

**Batas alat.** Indeks otomatis melacak kode dan impor literal lokal. Audit AST tambahan memverifikasi keluaran pada snapshot di atas. Aturan Git mengamati jalur berkas yang berubah. Ketepatan narasi dokumen, cakupan izin pada Server Actions, fragment anchor dan URL eksternal memerlukan pemeriksaan terpisah. Uji fixture tidak membuktikan kesetaraan semua alur bisnis.

## Pemeriksaan pada distribusi akhir

Setelah seluruh dokumen digabung, `npm run check:local` berjalan dengan kode keluar 0 pada salinan lengkap. Pemeriksaan mencakup kontrak API, dokumentasi, typecheck, kedua kasus CSV, delapan tes domain HR dan 13 tes portal. Pada checkout Git sementara dari distribusi ini, pemeriksa menerima baseline bersih dan menolak penghilangan satu SKILL.md wajib. Perubahan pada actions.ts memerlukan dokumen API dan modul. Pemeriksa menolak contoh yang belum memperbarui keduanya dan menerima contoh dengan kedua kategori dokumen berubah. Validasi isi narasi tetap memerlukan penelaahan.
