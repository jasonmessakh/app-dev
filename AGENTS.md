# Eunike SuperApp 2027

## Tahap 0 · Pendaftaran Anak

Baca [keputusan aktif, pemetaan dan hasil uji](docs/qa/tahap-0.md) sebelum mengubah penerimaan SK, keluarga, aktivasi atau pendamping. Untuk keluarga lama, pakai **Portal Member → Pendaftaran Anak**. Baca keluarga dari relasi orang tua terverifikasi dalam sesi. Satu periode SK mengizinkan satu pengajuan per keluarga. Pengirim Visi Misi pertama melanjutkan, pasangan memantau. Undangan individu tetap milik masing-masing orang tua.

Pertahankan pilihan per anak, termasuk dua anak yang didaftarkan bersamaan dan saudara yang hanya dicatat. Usia di bawah lima tahun hanya informasi. Aktivasi anak tambahan tidak membuat login, keluarga atau orang tua baru, tidak mengubah sandi dan grup pribadi, serta mengikuti pengaturan pendamping admin. Jaga riwayat grup dan absensi. Akun Member baru pada aktivasi pertama berupa akses pribadi per orang tua, dengan sandi awal MM-DD-YYYY yang wajib diganti.

Uji `npm run test:sk:db` dan `npm run test:sk:household-ui` pada data sintetis setelah migrasi 0009 dan impor grup. Alur lengkap untuk keluarga lama masih dalam pengembangan dan bahan diskusi. Parent Control, revisi berikutnya dan persiapan staging memiliki lingkup tersendiri.

**Koreksi izin oleh Atasan 1.** [Alur operator, contoh saldo minus dan rekap HRD](docs/qa/koreksi-izin-atasan.md).

Untuk setiap perubahan tampilan Admin, termasuk saat diakses dari ponsel, ikuti [buku panduan UI/UX Admin](docs/ui-ux/Pedoman_UI_UX_Admin.md). Gunakan contoh komponen pada bagian 3 dan 4. Catat pemeriksaan peran, rute, interaksi dan ukuran layar pada [catatan implementasi](docs/qa/implementasi-pedoman-admin.md). Pedoman merek yayasan mengatur formulir publik dan portal Member/Staff.

Revisi HR dan portal HP. [Aturan durasi, bobot laporan, navigasi berdasarkan peran, migrasi dan skenario uji](docs/qa/durasi-izin-dan-portal.md).

Folder yang memuat file ini dan package.json adalah proyek yang dikerjakan. Kode aktif berada di src/, migrasi di drizzle/, pengujian di tests/. Paket ini tidak memuat docs/arsip/. Gunakan checkpoint untuk menelusuri perbedaan dengan aplikasi asal.

## Mulai sesi pengembangan

1. Baca [rilis Beranda, Profil dan daftar Admin](docs/qa/portal-profil-direktori.md), [Serah terima pengembangan 10 Desember](docs/qa/baseline-admin-2026-12-10.md) dan [peta modul](PETA_MODUL_EUNIKE.md) untuk memilih panduan, sumber, dan uji fitur yang diminta. Untuk perubahan portal atau kalender, baca [checkpoint portal](docs/CHECKPOINT_PORTAL_KALENDER.md) dan [kontrak kalender](docs/calendar.md). Login Member dan Staff memakai satu identitas, shell mobile dan menu sesuai tugas. Portal desktop memeriksa scope Super Admin, Admin BPE atau Admin HRD pada server. Pertahankan satu akun per orang ketika menambahkan peran Member untuk orang tua yang sudah Staff. Untuk perubahan modul yang mempunyai jadwal gunakan template modul, periksa sumber jadwal pada kedua kalender, lalu uji batas akses.

2. Untuk perubahan Grup, baca docs/CHECKPOINT_MANAJEMEN_GRUP.md serta docs/modules/group.md. Ikuti pilihan terbaru dari pemilik produk.
3. Jika memerlukan acuan yayasan, buka docs/dokumentasi-yayasan/. Di dalamnya tersedia spesifikasi, arsitektur, kamus data, SOP, runbook Docker, matriks UAT, dokumen serah terima, dan PDF dokumentasi.
4. Periksa rute dan aksi yang sudah membaca atau menulis tabel terkait. Gunakan identitas akun, profil, keluarga, dan pegawai sesuai relasinya. Cocokkan izin pada aksi server dengan cakupan peran yang disetujui.

## Ketika membuat perubahan

Setiap perubahan implementasi harus disertai pembaruan dokumentasi dalam perubahan yang sama. Perbarui panduan setiap modul yang terdampak di `docs/modules/` dan dokumen teknis, operasional atau yayasan yang menjelaskan perilaku yang berubah. Untuk perbaikan internal, catat lingkup teknis dan hasil uji pada dokumen modul. Modul baru memerlukan panduan dari [template](templates/module.md), entri di `scripts/module-docs.json` dan di [peta modul](PETA_MODUL_EUNIKE.md). Untuk modul berjadwal, perbarui juga [kontrak kalender](docs/calendar.md) dan uji cakupan HP serta Admin.

Catat keputusan, berkas serta migrasi yang berubah, perintah uji, hasil aktual dan pemeriksaan yang tertunda menurut [aturan sinkronisasi](docs/development/documentation-sync.md). Gunakan checkpoint sesuai rilis. Periksa bahwa petunjuk aktif, changelog dan tautan mencerminkan implementasi sebelum menutup pekerjaan.

Untuk menjalankan pengujian integrasi, gunakan database pengembangan kosong berakhiran _test. Jalankan uji HR sebelum membuat akun atau menjalankan uji SK. Lihat perintah di checkpoint.

## Mulai percakapan berikutnya

“Baca AGENTS.md dan catatan serah terima yang ditautkan di atas. Cocokkan kebutuhan saya dengan PETA_MODUL_EUNIKE.md, lanjutkan dari source aktif, lalu dokumentasikan perubahan dan hasil uji.”

## Rujukan untuk mengerjakan klon

Gunakan salinan ini untuk pengembangan. Hormati instruksi di atas dan AGENTS.md terdekat dengan berkas yang disentuh. Aplikasi memakai Next.js App Router, React, TypeScript, server actions, Drizzle untuk alur SK dan PostgreSQL melalui pg untuk banyak layanan HR. Versi terpasang mengikuti lockfile. Pertahankan kontrak antarmuka, URL, tata letak, data lama, transaksi, pelokalan dan batas otorisasi ketika kebutuhan tidak mengubahnya.

Mulai dari [alur pengembangan](docs/development/workflow.md) dan catatan modul di `docs/modules/`. Status dan bukti audit awal ada di `docs/01-project-audit/`. Lihat [aturan sinkronisasi](docs/development/documentation-sync.md) dan keterampilan sesuai tugas di `.agents/skills/`. Log historis membantu menemukan keputusan, sedangkan perilaku aktif harus ditelusuri dari rute, aksi, kueri, migrasi, dan pengujian versi ini. Bedakan temuan CONFIRMED, INFERRED, PROPOSED, UNKNOWN dan NEEDS_CONFIRMATION. Catat cakupan bukti, termasuk hasil yang belum diuji.

## Batas keputusan

Kerjakan pembacaan, perubahan lokal yang dapat ditinjau, uji dengan data sintetis dan perbaikan dokumentasi sesuai lingkup tugas. Minta keputusan pemilik produk ketika aktor, semantik data, cakupan akses atau dampak lintas modul belum ditentukan dan akan mengubah implementasi. Pertahankan keputusan yang telah diberikan. Penghapusan data, akses produksi, perubahan arsitektur di luar lingkup, pengiriman kredensial, push ke remote atau deployment memerlukan otorisasi khusus. Jauhkan nilai rahasia dan data keluarga/pegawai dari log, tangkapan layar, fixture, pesan galat dan commit.

## Kode, pengujian, dan penutupan

Temukan pemanggil sebelum mengubah tipe atau ekspor. Jaga logika domain murni terpisah dari efek samping, gunakan validasi server, kueri berparameter dan transaksi sesuai pola modul. Periksa ulang aktor dan kepemilikan pada setiap operasi terlindungi. Pertahankan gaya penulisan dan komponen UI setempat. Perubahan skema memerlukan penelusuran constraint dan pengujian migrasi pada basis data terisolasi. Hindari menyunting migrasi dasar yang telah dirilis.

Mulai dari keadaan kerja yang diketahui. Bila tersedia Git, baca status dan diff sebelum menyunting. Jaga perubahan pihak lain dan batasi commit lokal sesuai tugas. Setiap perubahan perilaku menyertakan kriteria penerimaan, pengujian jalur normal dan penolakan yang relevan, serta dampak terhadap data lama. Periksa tipe, build dan `npm run check:docs` sesuai perubahan. Untuk pekerjaan yang terhambat, cantumkan tahap, bukti dan prasyarat yang belum tersedia. Akhiri dengan ringkasan perilaku, berkas/migrasi, hasil perintah aktual, pembaruan dokumentasi serta verifikasi yang masih terbuka.
