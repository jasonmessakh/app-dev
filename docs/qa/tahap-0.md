# Tahap 0 · Pendaftaran Anak pada keluarga lama

**15 Desember 2026** · Acuan awal GitHub `9d5d5cf`. Perubahan ini mencakup penerimaan SK dan aktivasi. Tahap 1, data uji massal Tahap 2 dan penerapan di VPS berada di luar rilis ini.

## Keputusan produk

Satu keluarga mengirim **satu pengajuan per periode SK**. Satu formulir dapat mencatat sampai empat anak. Pilih **Ya** untuk setiap anak yang ikut, termasuk dua saudara sekaligus. Pilih **Tidak** untuk saudara yang hanya dicatat. Riwayat dan kelompok belajar anak lama tetap ada.

**Catatan pengembangan dan bahan diskusi.** Untuk sementara keluarga lama tetap melewati rangkaian lengkap dari Visi Misi sampai daftar ulang. Keputusan dan wawancara berlaku pada satu pendaftaran bersama. Status yang ditampilkan pada setiap anak mengikuti pendaftaran tersebut. Pemangkasan tahap dan keputusan berbeda per anak masih memerlukan keputusan pemilik proses. Parent Control belum diaktifkan.

Usia di bawah lima tahun hanya keterangan. Aplikasi tidak menghitung usia, menolak berdasarkan tanggal ulang tahun kelima, atau memilih kelas berdasarkan umur. Tanggal lahir tetap disimpan untuk identitas. Pilihan awal hanya grup aktif bertipe SK Anak Balita. Admin tetap dapat memindahkan anak ke kelas lain.

## Alur operator dan keluarga

1. Keluarga lama masuk ke **Member → Pendaftaran Anak**. Sistem menampilkan periode yang dibuka admin melalui `periode_sk`. Orang tua pertama yang berhasil mengirim Visi Misi menjadi pengaju. Membuka formulir saja belum mengambil hak mengajukan.
2. Pengaju memilih lanjut, tunda, atau berhenti. Bila lanjut, periksa pilihan setiap anak, pembayaran dan referensi. Pengajuan yang ditunda atau dihentikan tetap tercatat pada periode tersebut. Hubungi BPE jika ada koreksi. Belum ada fitur alih pengaju atau pembukaan ulang otomatis pada periode yang sama.
3. Pasangan melihat proses dari portal. Hanya pengaju yang melanjutkan pendaftaran dan mengisi atau memperbaiki daftar ulang. Undangan **individu** merupakan jawaban pribadi masing-masing orang tua. Undangan itu tidak memberi hak mengedit pengajuan bersama. Referensi mengisi tautan pribadi mereka secara terpisah.
4. BPE mengatur wawancara. Pewawancara menyimpan rekomendasi dan catatan. Portal keluarga menampilkan status tanpa jawaban, catatan internal, rekomendasi atau tautan rahasia penerima lain.
5. BPE menerima atau menolak pengajuan. Untuk keluarga yang diterima, BPE memilih **Buat form daftar ulang**. Pengaju membuka **Isi daftar ulang** di portal, memeriksa anak yang dipilih dan menentukan grup Balita. BPE meninjau lalu mengaktifkan. Riwayat per anak bisa dibuka kembali oleh kedua orang tua.
6. Keluarga baru memakai formulir publik. Gunakan ayah dan ibu atau satu orang tua sesuai data yang sebenarnya. Saat aktivasi, buat satu login per orang tua yang belum memiliki akun. Akun Staff yang terverifikasi mendapat akses Member dengan identitas dan sandi lama. Anak tidak memperoleh login.

## Akses dan identitas

| Pelaku | Boleh | Pembatasan |
|---|---|---|
| Ayah atau ibu terverifikasi | Melihat riwayat keluarga dan mengajukan pada periode yang tersedia | Harus berperan Anggota, selesai mengganti sandi awal dan terhubung ke satu keluarga sah |
| Pengaju | Mengirim formulir bersama dan memperbaiki daftar ulang sebelum aktif | Tidak bisa menunjuk keluarga lain atau mengganti identitas anak saat daftar ulang |
| Pasangan | Melihat progres dan menjawab undangan individu sendiri | Tidak bisa mengirim ulang pengajuan, mengganti anak atau mengisi daftar ulang |
| Profil anak, keluarga lain, relasi ambigu | Mengakses layanan lain sesuai peran | Tidak menerima data atau akses edit pengajuan keluarga ini |
| BPE dan Super Admin | Meninjau, memutuskan dan mengaktifkan | Tidak dapat mengganti keluarga yang sudah terikat ke pengajuan Member |

Akun Member baru hasil aktivasi memakai tanggal lahir pemilik dalam format **MM-DD-YYYY**. Contoh fiktif untuk 30 Januari 1999 adalah `01-30-1999`. Login pertama mewajibkan ganti sandi. Jangan mengirim sandi lewat pesan, menyimpan nilai awal di log, atau mereset akun lama. Tanggal lahir mudah ditebak. Untuk produksi, pertimbangkan tautan aktivasi sekali pakai yang memiliki masa berlaku. Akun latihan yang dikenali secara khusus tetap mengikuti konfigurasi demo.

## Pemetaan data dan integritas

| Titik proses | Penyimpanan dan pemeriksaan |
|---|---|
| Sesi dan keluarga | `auth_account.profile_id` → `profile_family`. Gunakan `familyRosterCtes` yang juga dipakai absensi. Peran harus ayah/ibu, profil dewasa, satu hubungan keluarga dan satu orang per peran. |
| Visi Misi | `visi_misi.family_id`, `owner_profile_id` dan `period_id` diisi bersama. Indeks unik keluarga dan periode menentukan pemenang saat dua kiriman bersamaan. Data publik dan lama tetap boleh memiliki tiga nilai kosong. |
| Pendaftaran | Kunci baris Visi Misi sampai transaksi selesai. Isi `registration_sk.visi_misi_id` dan tautan balik `visi_misi.registration_sk_id`. Label periode disalin dari pengaturan. Jika lanjut, simpan baris `registration_sk_parents`, `registration_sk_children` dan `registration_sk_reference`. Simpan jawaban `form_response` dan `form_answer` ketika ada versi formulir aktif. |
| Wawancara dan keputusan | `interview_schedule` menyimpan jadwal, jawaban internal dan status. `registration_sk.status` menyimpan keputusan. `daftar_ulang.registration_sk_id` unik. |
| Aktivasi | Hanya `is_register=true` diteruskan. Cek lagi pilihan grup dan keluarga di server. Cocokkan nama serta tanggal lahir dalam keluarga. Tahan data ambigu. Pakai kembali profil yang cocok. Tambah profil baru pada `profile` dan relasi Anak pada `profile_family` tanpa membuat `user` atau `auth_account` untuk anak. |
| Grup dan komitmen | `profile_group` menampung anak sebagai anggota dan orang tua sebagai pendamping menurut `group_attendance_policy.track_companions`. Satu pasangan profil dan grup hanya memiliki satu relasi. Komitmen positif pada anak baru disimpan di `persembahan`. |
| Riwayat | Saat anak terakhir meninggalkan grup, lepaskan hanya pendamping otomatis yang tak diperlukan. Riwayat keanggotaan dan peserta sesi lama tetap tersimpan. Pertahankan pendamping manual, pengurus, serta grup pribadi lain. |

Data lama tanpa ikatan Member baru bisa ditampilkan melalui `daftar_ulang.family_id` yang sudah aktif. Untuk baris tersebut, sistem memakai ID periode dalam jawaban formulir berversi. Bila tidak ada versi, sistem mencocokkan label tersimpan. Pada kasus tanpa versi dan label yang telah berubah, periksa riwayat bersama BPE. Jangan menyimpulkan kepemilikan dari URL, nama keluarga atau nomor telepon. Pengajuan publik anonim belum memiliki ID keluarga sampai proses pencocokan. Jaminan unik di database berlaku untuk pengajuan yang sudah terikat pada keluarga dan periode.

## Pemasangan dan pengujian

Gunakan migrasi [0009](../../drizzle/0009_sk_family_application.sql) beserta jurnal dan snapshot. Uji pada PostgreSQL lokal terisolasi dengan nama berakhiran `_test`. Terapkan `npm run db:deploy` dan `npm run db:import:groups` sebelum menjalankan aplikasi baru. Pertahankan UUID periode saat mengubah label. Jangan menghapus periode yang sudah dirujuk. Untuk pemulihan, gunakan cadangan yang sudah diuji. Jangan menghapus kolom kepemilikan atau menjalankan versi aplikasi lama untuk menerima kiriman Member.

Pengujian peramban memakai `SK_TEST_APP_URL` dan `SK_TEST_CHROMIUM`. Gunakan URL loopback dan basis data yang sama dengan aplikasi. Jalankan rangkaian yang membutuhkan basis data kosong secara terpisah. Gunakan data sintetis saja. Tujuh skenario penerimaan baru tersedia di [matriks UAT](../dokumentasi-yayasan/06_Matriks_UAT.xlsx) dengan ID `UAT-SK0-01` hingga `UAT-SK0-07`. Hasil lokal yayasan tetap diisi oleh penguji yayasan.

## Hasil verifikasi 15 Desember 2026

Seluruh pengujian memakai data sintetis di lingkungan lokal dengan Node.js 24.22.3, PostgreSQL 17.10 dan Chrome for Testing 159. Aplikasi berjalan dari hasil `npm run build` Next.js 15.5.29. Rangkaian berikut melaporkan **139 tes lulus** menurut penghitung Node.js, termasuk grup pengujian yang dihitung sebagai tes induk.

| Rangkaian | Perintah atau skrip npm | Hasil |
|---|---|---|
| Pemeriksaan lokal | `npm run check:local` | 47 lulus. Tipe TypeScript, kontrak API, dokumentasi, indeks, metadata skill dan sumber PDF sesuai. |
| SK dan grup | `test:sk:db`, `test:groups`, `test:sk:member-db`, `test:meetings:db` | 12 + 11 + 4 + 9 lulus. Termasuk peran, pendamping, absensi dan transaksi yang dibatalkan saat konflik. |
| Regresi HR dan data demo | `test:hr:db`, `test:hr:correction`, `test:demo` | 26 + 9 + 9 lulus pada basis data uji terpisah. |
| Alur melalui peramban | `test:sk:household-ui`, `test:sk:activation-ui`, `test:sk:decision`, `test:family:ui`, `test:sk:class-ui`, `test:admin:ui` | 2 + 1 + 6 + 1 + 1 + 1 lulus. |
| Pemeriksaan tambahan | `node scripts/check-docs.mjs --base main` sebelum penggabungan dan `python3 tools/database_docs.py --check` | Dokumen sesuai dengan perubahan. Kamus data mencakup 71 tabel, 584 kolom dan 106 relasi kunci asing. |

### Bukti pada alur utama

- Saat ayah dan ibu mengirim Visi Misi bersamaan, hanya satu pengajuan tersimpan. Dua tab pengaju juga hanya menghasilkan satu pendaftaran. Pasangan dapat memantau proses dan mengisi undangan pribadinya sendiri.
- Dari tiga anak di formulir, hanya dua bertanda **Ya** yang masuk daftar ulang. Pengujian melewati isian individu dan referensi, wawancara, keputusan, daftar ulang serta aktivasi. Dua anak dalam grup yang sama menghasilkan dua pendamping, tanpa duplikasi akun. Keterangan usia tidak menghalangi pengiriman.
- Pada jalur publik dengan ibu saja, aktivasi membuat satu akun. Sandi tanggal lahir berformat MM-DD-YYYY membuka halaman wajib ganti sandi. Perubahan nama periode setelah aktivasi tidak membuka pengajuan kedua saat ID periode tersimpan.
- Migrasi diuji pada basis data kosong serta salinan demo versi 0008. Setelah menjalankan `db:deploy` dua kali, jumlah dan sidik data pada kolom lama tetap identik untuk 1.455 baris di 14 tabel yang diperiksa. Pemeriksaan `db:check` juga lulus.
- Sesudah pemeriksaan migrasi, aktivasi kasus demo 10 di salinan tersebut menambah satu profil anak dan dua pendamping. Jumlah keluarga, pengguna dan akun tetap. Seluruh data `auth_account` identik. Percobaan memperbaiki akses melalui pengajuan anak tambahan ditolak tanpa mengubah data.

Tim yayasan masih perlu melakukan UAT pada perangkat nyata dan memeriksa kebijakan grup masing-masing. Hasil otomatis ini belum mencakup pengiriman WhatsApp, server Hostinger atau data staging.
