# Checkpoint Codex | Pendaftaran SK dan aktivasi keluarga
Tanggal 30 November 2026. Tahap 1. Basis rilis Eunike SuperApp 2027 HR.

## Status source

Source aktif ada di folder yang memuat package.json. Paket ini menyatukan unggahan awal, dokumentasi yayasan dan peta modul. Perubahan Tahap 1 disusun kembali berdasarkan perubahan kode yang tercatat dalam percakapan. Arsip awal yang diunggah dapat diperiksa di docs/arsip/Sumber_sebelum_Tahap_1.zip. Kesetaraan byte dengan ZIP keluaran Tahap 1 terdahulu belum diverifikasi. Skema database untuk perubahan Tahap 1 tetap memakai migrasi rilis HR yang sudah ada.

## Catatan perubahan

| Tahap | Keputusan dan implementasi | File utama |
|---|---|---|
| 1. Keputusan keluarga | Setelah Profil Singkat, memilih menunda atau tidak lanjut menampilkan Simpan keputusan. Aplikasi berhenti di bagian keputusan. Parser server memakai potongan definisi versi aktif yang sama. Pilihan lanjut membuka enam bagian pada formulir bawaan. | src/forms/registration-steps.ts, src/components/form-renderer.tsx, src/app/(user)/pendaftaran/actions.ts |
| 2. Draf | Halaman konfirmasi sebelumnya menghapus semua kunci berawalan draft-. Sekarang aksi formulir mengembalikan tujuan sukses setelah transaksi. Renderer membersihkan draftKey milik formulir pengirim. Mengakses ulang halaman terima kasih tidak menghapus isian. | src/components/form-renderer.tsx, src/lib/form-parse.ts, aksi pendaftaran, Visi Misi dan isian pribadi di src/app/(user), src/app/(user)/terima-kasih/page.tsx. Komponen clear.tsx lama dilepas. |
| 3. Navigasi publik | Tab pertama sesuai alur, tab kedua Bantuan. Tautan pendaftaran, daftar ulang dan isian pribadi mempertahankan konteks kembali ketika membuka Bantuan dalam tab browser yang sama. Login staf memiliki layout sendiri. | src/components/bottom-nav.tsx |
| 4. Admin responsif | Sidebar dan grid desktop berlaku mulai 1024 px. Di ponsel, tombol Menu membuka daftar halaman dan kartu tersusun vertikal. Tabel lebar dapat digeser di dalam kartu. | src/app/admin/layout.tsx, src/components/admin-mobile-menu.tsx, src/app/admin/ui.tsx, halaman admin dengan grid |
| 5. Aktivasi keluarga lama | Sistem memilih keluarga otomatis jika kedua nama orang tua cocok dalam satu keluarga, minimal satu kontak orang tua yang bersangkutan cocok, dan hanya ada satu kandidat. Kasus lain memerlukan keputusan petugas. | src/lib/sk-family-match.ts, src/lib/sk-activation.ts, src/app/admin/daftar-ulang/actions.ts, src/app/admin/pendaftaran/[id]/page.tsx, src/app/(user)/daftar-ulang/[token]/actions.ts |
| 6. Label isian | Label teks, tanggal, dropdown, unggahan dan textarea terhubung ke input masing-masing. | src/components/form-renderer.tsx |
| 7. Regresi | Skrip test:sk:db menggunakan fungsi transaksi yang juga dipanggil dari halaman admin. | package.json, tests/sk/activation.integration.ts |

## Cara aktivasi bekerja pada Tahap 1

1. BPE membuka Admin → Pendaftaran → Detail → Daftar Ulang pada status terisi. Sistem membandingkan nama profil dengan peran Ayah dan Ibu melalui profile_family. Nama dinormalisasi untuk kapital dan spasi, email untuk kapital, dan nomor HP Indonesia untuk tanda baca serta awalan 0 atau 62.
2. Jika syarat otomatis terpenuhi, aplikasi memakai family.id lama. Profil ayah dan ibu serta keanggotaan yang sudah ada dipertahankan.
3. Pada kasus lain petugas memeriksa nama dan alamat, memilih keluarga lama yang tepat, atau mengonfirmasi keluarga baru. Sistem memeriksa kecocokan kembali saat Aktifkan ditekan.
4. Di dalam keluarga terpilih, anak yang nama dan tanggal lahirnya sudah tercatat dilewati. Jika nama sama dan salah satu tanggal lahir kosong, petugas perlu melengkapi data sebelum mengulangi aktivasi. Anak baru dapat memperoleh grup dan komitmen persembahan sesuai isian.
5. PostgreSQL advisory lock dan penguncian baris daftar ulang mencegah dua aktivasi menghasilkan dua perubahan. Penyimpanan formulir publik juga memeriksa status aktif ketika menulis. Rekonsiliasi profil ganda yang sudah ada di data lama merupakan pekerjaan terpisah.

## Hasil dari sesi Tahap 1 sebelumnya

- Pada uji browser, menunda menyimpan status ditunda tanpa pembayaran, referensi atau formulir orang tua. Memilih lanjut mengembalikan alur lengkap.
- Dari dua draf dalam browser yang sama, hanya draf Visi Misi yang terhapus setelah pengiriman Visi Misi. Tab Bantuan dapat kembali ke pendaftaran dengan parameter keluarga.
- Area utama halaman pilih modul mencapai 390 px di viewport 390 px. Di viewport 1440 px, area utama 1152 px dan sidebar 288 px.
- Keterangan usia lima tahun ke bawah tampil. Usia tetap berupa informasi sesuai keputusan pemilik produk.
- Uji aktivasi lokal mengonfirmasi ID profil orang tua tetap sama setelah anak kedua ditambahkan. Penambahan anak lama dilewati dan pengiriman aktivasi serentak hanya menghasilkan satu perubahan. Uji halaman admin mengonfirmasi pilihan keluarga secara manual.
- Verifikasi ini menggunakan Chromium dan data sintetis. UAT oleh BPE dengan contoh keluarga lama dari yayasan masih terbuka.

## Mengulang uji setelah mengekstrak paket

Gunakan Node.js 24 dan PostgreSQL 17. Untuk pengujian integrasi, arahkan DATABASE_URL ke database tes baru berakhiran _test dan HR_PROOF_DIR ke direktori bukti sementara yang bisa ditulis. Uji HR memerlukan tabel akun dan pegawai kosong saat dimulai.

```sh
npm ci --legacy-peer-deps
npm run typecheck
npm run test:hr
npm run db:deploy
npm run db:import:groups -- --check
npm run db:import:groups
npm run test:group-import
npm run test:hr:db
npm run test:sk:db
npm run build
```

Untuk instalasi dengan data yang sudah ada, ikuti docs/RUNBOOK_INTEGRASI_HR.md. Catatan verifikasi pengemasan tersedia di docs/VERIFIKASI_PAKET.md.

## Untuk sesi berikutnya

Baca PETA_MODUL_EUNIKE.md untuk status modul dan rancangan langkah pertama Group. Untuk UAT SK, minta BPE memeriksa keluarga baru, anak kedua dari keluarga lama, serta nama orang tua serupa di dua keluarga. Catat hasil di 06_Matriks_UAT.xlsx. Domain VPS dan uji membuka tautan WhatsApp dari HP penerima menunggu deployment. Konfigurasi Docker masih menggunakan APP_URL lokal.

## Data latihan Tahap 4

Sepuluh pendaftaran sintetis untuk mencoba alur ini tersedia melalui `npm run db:demo`. Kasus 10 menyiapkan aktivasi anak kedua pada keluarga lama. Daftar akun, hasil uji baru dan petunjuk pemakaian ada di [checkpoint data demo](CHECKPOINT_DATA_DEMO.md).

## Pembaruan akses orang tua, 1 Desember 2026

Aktivasi dari detail daftar ulang membuat atau menautkan satu akun Member per orang tua yang tercantum. Sistem memeriksa email pribadi, nama, profil dan relasi keluarga. Jika profil Staff yang cocok sudah tertaut ke akun aktif, sistem menambahkan peran Anggota ke profil tersebut. Hash sandi, kewajiban ganti sandi dan peran kerja yang sudah ada tetap berlaku. Petugas BPE menangani semua cabang melalui panel Admin.

Pada pertemuan penyambutan, sampaikan alamat `/masuk/member` dan instruksi menggunakan email masing-masing. Untuk akun baru, sandi awal memakai delapan digit tanggal lahir orang tua sesuai urutan DDMMYYYY. Login pertama mewajibkan sandi baru. Untuk akun lama gunakan sandi yang biasa dipakai. Sistem tidak mengirim pengumuman otomatis.

Jika email ayah dan ibu sama, akun lama nonaktif, atau informasi identitas bertentangan, aktivasi dibatalkan dalam transaksi yang sama. Keluarga dapat memperbaiki daftar ulang berstatus terisi. Untuk keluarga yang sudah aktif sebelum pembaruan, BPE dapat menggunakan **Periksa dan lengkapi akses Member orang tua** pada detail pendaftaran; proses ini tidak menyentuh grup, anak atau komitmen. Riwayat yang memerlukan koreksi identitas perlu direkonsiliasi lebih dulu.

Berkas utama adalah `src/lib/member-provisioning.ts`, `src/lib/member-password.ts`, `src/lib/sk-activation.ts`, detail pendaftaran di panel Admin dan formulir daftar ulang keluarga. Proses memakai tabel yang sudah tersedia. Uji integrasi ada di `tests/sk/activation.integration.ts`.

## Grup per anggota keluarga, 2 Desember 2026

Melalui tautan daftar ulang, keluarga memilih satu atau beberapa grup aktif untuk setiap orang tua dan anak yang dicantumkan, sampai empat anak. Pilihan ditampilkan menurut jenis grup dan disimpan per biodata di `daftar_ulang.data`. BPE membuka **Tinjau dan aktifkan**, memeriksa pilihan setiap orang dan mencocokkan keluarga. Aktivasi mencatat pilihan pada `profile_group` menggunakan masing-masing ID profil, termasuk profil keluarga lama yang cocok. Penugasan pengurus dan pendamping yang sudah ada dipertahankan. Setelah migrasi status, keanggotaan Cuti, Lulus dan Nonaktif memerlukan pemeriksaan petugas. Katalog resmi memisahkan empat tipe untuk orang tua dan tiga tipe untuk anak. [Katalog, impor dan status](modules/group.md).

Daftar ulang lama berstatus terisi yang belum memuat grup harus dilengkapi kembali oleh keluarga dari tautan yang sama. Untuk keluarga yang sudah aktif, petugas dapat memeriksa akses login orang tua melalui **Periksa akses**. [Panduan operasional dan skenario uji](modules/aktivasi.md) · [Data contoh grup](CHECKPOINT_DATA_DEMO.md).
