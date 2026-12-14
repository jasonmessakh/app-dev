# Menjaga dokumentasi tetap sejalan dengan kode

Jalankan pemeriksaan saat mengubah perilaku publik, skema, navigasi atau batas kewenangan. Simpan audit awal sebagai rekaman versi sumber. Perbarui dokumen aktif dan catatan perubahan berikutnya agar pembaca dapat membedakan keadaan awal dari implementasi terbaru.

| Pemicu | Bukti yang dibaca | Dokumen dan pemeriksaan yang diperbarui |
|---|---|---|
| Tabel, kolom, view, FK atau migrasi | schema*.ts, SQL, jurnal, release.ts dan pemanggil | Kamus data, daftar tabel, ERD, daftar migrasi, modul pemilik dan uji instalasi/peningkatan. Bedakan relasi DB dengan relasi di layanan. |
| HTTP handler, parameter atau bentuk respons | route.ts, guard, header, body dan unduhan | Inventaris endpoint, spesifikasi OpenAPI untuk operasi HTTP yang dapat dibuktikan, matriks akses dan uji kontrak. |
| Server action atau alur mutasi | FormData, guard, transaksi, redirect/revalidasi, pemanggil | Inventaris aksi, alur modul dan kasus uji. Catat kontrak fungsi/framework. |
| Peran, penugasan atau perubahan identitas | requireRole, pageUser, requireUser, query pembatas objek dan role mapping | Matriks peran/izin, dokumentasi keamanan, ketentuan navigasi dan uji lintas peran. |
| Menu, halaman, komponen, token visual | Segment App Router, layout, StaffShell/BrandShell, CSS dan service worker | Peta situs, inventaris halaman/komponen, panduan UI/UX serta uji interaksi dan responsif. |
| Modul atau aturan bisnis | Page, action, service dan sumber data | Dokumen modul dan alur, inventaris fitur dan dependensi, PETA_MODUL_EUNIKE.md, status implementasi dan uji penerimaan. |
| Dependensi eksternal, penyimpanan atau perubahan arsitektur | Paket terkunci, konfigurasi, pemanggilan runtime, Docker dan volume | Ikhtisar arsitektur, peta integrasi, env/setup, prosedur pemulihan, logging dan ADR untuk keputusan signifikan. |
| Prosedur operasional yayasan, alur pengguna atau penerimaan | Perilaku per peran, langkah operator dan hasil uji | Perbarui Word spesifikasi, SOP atau runbook yang terdampak serta skenario pada matriks UAT. Bangun ulang PDF gabungan jika salah satu dari lima Word berubah, sesuai [panduan dokumentasi yayasan](../dokumentasi-yayasan/README.md). |
| Perbaikan atau rilis | Diff sebelum/sesudah, hasil tes, kendala lingkungan | Changelog, log implementasi, checkpoint modul serta status/fungsi yang masih memerlukan UAT. |

1. Baca perubahan dan daftar pemanggilnya. Satu perubahan dapat menyentuh beberapa baris dalam matriks.
2. Ubah dokumentasi aktif pada perubahan yang sama. Simpan sumber dan nama simbol dekat klaim, terutama untuk hak akses dan efek samping. Pisahkan rencana migrasi dari migrasi yang telah diuji.
3. Jalankan pemeriksaan di root dengan basis perubahan yang sesuai dari tabel berikut. Untuk rilis ZIP, ekstrak salinan lama ke direktori terpisah. Gunakan folder yang berisi package.json dan src sebagai nilai opsi. Simpan hasil perintah dan identitas rilis pembanding.
4. Bandingkan hasil pemeriksaan dengan diff. Periksa bahwa rujukan jalur/URL, hasil uji, status modul dan entri changelog benar untuk versi ini. Catat perintah yang terhambat dan penyebabnya sebelum menutup tugas.

## Perintah pemeriksaan

| Perintah | Hasil yang benar-benar diperiksa |
|---|---|
| `npm run docs:generate` | Menulis ulang peta impor lokal dan lokasi halaman/handler. Tinjau perubahannya dalam diff. |
| `npm run check:docs` | Membandingkan metode, kolom CSV dan simbol aksi dengan dokumen API. Memeriksa indeks impor, tautan lokal termasuk pada changelog, tautan dari peta modul ke setiap panduan di `docs/modules/`, metadata instruksi agen serta pemetaan setiap sumber aplikasi JS, TS, JSX, TSX dan CSS di src ke dokumen yang ada. Memeriksa sidik SHA-256 lima Word dan PDF gabungan terhadap manifest hasil terbit. |
| `npm run check:docs -- --base HEAD` | Memeriksa perubahan terhadap revisi Git, termasuk berkas baru yang belum dilacak. Ganti HEAD dengan revisi awal untuk memeriksa beberapa commit. Perubahan tiap sumber membutuhkan penyuntingan dokumen pemilik yang tepat. |
| `npm run check:docs -- --base-dir "/arsip/rilis-lama/superapp-Eunike"` | Membandingkan isi dua direktori proyek, termasuk penambahan dan penghapusan. Opsi ini menjalankan aturan dokumen pemilik yang sama untuk rilis ZIP. Jalur contoh perlu diganti dengan lokasi hasil ekstraksi. |
| `python3 tools/database_docs.py --write` lalu `python3 tools/database_docs.py --check` | Membangkitkan lalu memeriksa kamus data, relasi dan ERD dari snapshot. Jalankan bersama tes migrasi pada database uji. |
| `node --test tests/docs/module-sync.test.mjs` | Menguji penolakan dokumen modul yang keliru, pemetaan sumber baru, tautan pada peta modul dengan atau tanpa rilis pembanding, dan perubahan Git yang belum dilacak atau dihapus. |
| `npm run check:local` | Menggabungkan pemeriksaan dokumen, TypeScript, regresi serialisasi CSV SK, perhitungan dan ekspor laporan semester anggota SK, domain HR, rekap bulanan, ekspor Excel HRD, pemilihan beranda dan pengurutan daftar Admin. Build serta uji database dijalankan terpisah menurut strategi QA. |

## Pemilik dokumentasi dan syarat selesai

[Daftar pemilik](../../scripts/module-docs.json) memasangkan file atau direktori kode dengan panduannya. Jalur direktori diakhiri garis miring. Jalur yang paling spesifik menentukan pemilik. Saat menambah modul, buat draf dengan `node scripts/scaffold-module.mjs nama-modul`, isi perilaku yang tersedia, tautkan panduannya dari peta modul, lalu daftarkan jalur implementasi. Jika modul baru dibuat dalam direktori milik modul lama, tambahkan pemetaan yang lebih spesifik. Ketika kode dipindahkan atau dihapus, pemeriksa juga memakai pemetaan dari rilis pembanding bila tersedia. Perbarui panduan asal dan panduan baru yang terdampak. Bila panduan lama dihapus karena modulnya dihentikan, perbarui peta modul dan changelog.

Gunakan salah satu opsi basis saat meninjau perubahan atau menyiapkan rilis. Jika perubahan menyentuh kalender dan aktivasi, kedua panduan pemilik harus ikut diperbarui. Perubahan layanan sumber kalender juga membutuhkan pembaruan kontrak kalender. Setiap panduan modul harus memiliki tautan Markdown langsung di peta modul. Aturan ini juga berlaku untuk panduan modul yang masih direncanakan dan diperiksa meski rilis pembanding belum tersedia. Berkas kategori lain mengikuti dampak pada tabel di atas. Untuk pergantian peran, sertakan instruksi bagi masing-masing pengguna dan batas akses yang berubah.

`docs:generate` hanya membangkitkan indeks kode. Saat tersedia rilis pembanding, pemeriksa membaca perubahan Git atau membandingkan isi berkas kedua direktori. Pengulas mesti membaca panduan, memeriksa akses dan alur pada sumber, lalu memastikan setiap klaim dan hasil uji sesuai versi yang dirilis. Baca juga SOP, PDF dan matriks UAT yang terdampak untuk menilai ketepatan isinya. Pemeriksaan manual mencakup modul yang berbagi file, perubahan konfigurasi, data, dan perilaku yang terlihat di modul lain. Tanpa basis, pemeriksaan hanya menilai keadaan berkas saat ini. Bila basis historis tidak tersedia, catat batas pemeriksaan pada catatan rilis.

## Modul yang menghasilkan jadwal

Ikuti [kontrak Kalender Eunike](../calendar.md) dan [template modul](../../templates/module.md). Setiap perubahan status, jadwal, kelas, penugasan atau peserta harus sama pada sumber serta hasil pembacaan kalender. Sertakan kasus uji akses langsung, pembatalan dan larangan membocorkan data pribadi ketika tanggal/rentang diproksikan kepada anggota tim.
