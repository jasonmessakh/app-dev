# Pemeriksaan otomatis kontrak API

Jalankan `node scripts/check-api-docs.mjs` dari root proyek. Skrip menggunakan Node dan modul bawaan. Exit code 0 berarti inventaris sesuai dengan pola sumber yang diperiksa, exit code 1 berarti ada perbedaan atau pola yang perlu ditelaah. Skrip hanya membaca source dan dokumentasi.

Pemeriksaan membandingkan jalur serta metode HTTP pada `src/app/**/route.*` dengan `docs/api/openapi.json`, lalu membandingkan `x-source` dan nilai serta urutan seluruh `x-csv-columns`. Seluruh berkas aksi dengan direktif tingkat modul dan seluruh nama fungsi ekspornya dicocokkan per berkas ke `docs/api/server-actions.md`. Penambahan, pemindahan, penghapusan dan duplikasi baris aksi memengaruhi hasil.

## Bukti uji pada salinan sementara

| Kondisi yang diuji | Exit code aktual | Hasil |
|---|---:|---|
| Source dan dokumen yang dikirim | 0 | 2 jalur, 2 metode, 36 aksi dalam 16 berkas sesuai |
| Ubah GET menjadi POST hanya di OpenAPI | 1 | Perbedaan metode pada /admin/export terdeteksi |
| Tukar dua kolom pertama CSV dalam OpenAPI | 1 | Perbedaan urutan kolom terdeteksi |
| Ganti nama fungsi submitIsian hanya di katalog | 1 | Fungsi pada berkas isian berbeda |
| Ganti x-source dengan jalur yang salah | 1 | Perbedaan jalur sumber terdeteksi |
| Pulihkan seluruh dokumen pada salinan uji | 0 | Seluruh kontrak kembali sesuai |

## Ruang lingkup

Pemeriksaan ini mengikuti konvensi kode yang tersedia. Setiap deklarasi ekspor berdiri di awal baris. Rute memakai fungsi HTTP bernama, bentuk URL statis, grup rute atau segmen dinamis tunggal, serta satu header CSV literal bernama `head`. Aksi memakai direktif `"use server"` di awal modul dan fungsi asinkron bernama. Susunan parameter, guard, semantik layanan, nomor baris dokumentasi, validitas OpenAPI secara menyeluruh, dan bentuk respons aktual masih memerlukan review atau pengujian integrasi.

Jika menambah jenis respons, bentuk ekspor atau pola routing lain, perluas pemeriksa dan pengujiannya bersama kontrak baru. Perbedaan menghentikan pemeriksaan agar pemilik perubahan meninjau dan memperbarui dokumentasi.
