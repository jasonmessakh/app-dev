# Uji browser formulir publik SK

**PASSED · 1 Desember 2026.** Build produksi dari salinan kode aplikasi clone dijalankan melalui server standalone Next.js 15.5.29. Pengujian memakai Chromium headless dan basis data khusus pengujian pada PostgreSQL 17.9 yang baru diinisialisasi. `db:deploy` memasang skema serta menerbitkan empat formulir bawaan. Data keluarga seluruhnya sintetis. Browser hanya dapat mengakses aplikasi lokal. Pengujian mengambil ID dan token fixture dari basis data lokal untuk membuka tautan formulir. Hasil penyimpanan diperiksa dengan query setelah masing-masing pengiriman.

| Jalur pengguna | Bukti UI dan basis data |
| --- | --- |
| Visi Misi | Tiga keluarga berhasil mengisi tiga bagian dan tiba di `/terima-kasih?f=visi-misi`. Tombol Lanjut pada bagian kosong menahan pengguna di bagian pertama. Setiap pengiriman menghasilkan satu baris berstatus `baru`. Nomor telepon lokal tersimpan dengan awalan 62. |
| Lanjutkan pendaftaran | Halaman `/pendaftaran?vm=…` mengisi nama suami dari Visi Misi. Enam bagian selesai dengan pilihan pembayaran Belum. UI menuju konfirmasi pendaftaran. Basis data memuat `registration_sk.status=diajukan`, `visi_misi.status=lanjut`, hubungan dua arah, satu anak, dua orang tua, dua referensi serta dua respons formulir (Visi Misi dan pendaftaran). |
| Menunda | Setelah memilih menunda, formulir selesai dalam satu bagian. UI menuju konfirmasi selesai. Status pendaftaran `ditunda`, Visi Misi `stop`, kedua rekaman saling merujuk. Dua respons tercatat, jumlah anak, orang tua dan referensi yang dibuat untuk pendaftaran ini masing-masing nol. |
| Tidak lanjut | Jalur satu bagian menghasilkan konfirmasi selesai, status `tidak_lanjut` dan `stop`. Pemeriksaan yang sama membuktikan hubungan dua arah, dua respons dan nol data turunan anak, orang tua serta referensi. |
| Referensi bertoken | Satu referensi mengisi enam bagian dan tiba di konfirmasi isian. Kolom `is_fill` menjadi true dan tepat satu respons `referensi` tercatat. Membuka kembali tautan yang sama sesudah commit menampilkan halaman tanpa formulir. |
| Individu bertoken | Satu orang tua mengisi empat bagian dan tiba di konfirmasi isian. Kolom `is_fill` menjadi true dan tepat satu respons `individu` tercatat. Membuka kembali tautan yang sama sesudah commit menampilkan halaman tanpa formulir. |

**Cakupan.** Jalur ini menguji Next Server Actions melalui browser dan penyimpanan ke PostgreSQL. Penerimaan pesan WhatsApp, unggahan bukti pembayaran, pemulihan draf lintas perangkat, dua submit bersamaan untuk token yang sama dan penggunaan pada perangkat fisik memerlukan pengujian tersendiri. Ini pengujian sekali jalan terhadap clone, bukan rangkaian CI yang otomatis dikirim bersama aplikasi.
