# Migrasi, view dan seed

## Artefak rilis

| Artefak | Peran |
| --- | --- |
| `drizzle.config.ts` | Mengarahkan Drizzle Kit ke enam berkas skema dan direktori `drizzle/`. Dialek PostgreSQL. |
| `drizzle/meta/_journal.json` | Jurnal versi format 7. Entri 0000 sampai 0009 mencatat baseline, katalog peran, status keanggotaan, absensi anggota, Manajemen Grup, durasi pengajuan HR, koreksi izin, kebijakan absensi per tipe serta pertemuan BOR dan QR. |
| `drizzle/0000_unified_hr.sql` | Baseline pembuatan tipe enum, tabel, constraint dan indeks. SHA-256 berkas asli adalah `1b287577bd682760b7b6baa156bf2d35a7e290fc66a3aed7049b6751629e1c5d`. |
| `drizzle/0001_admin_role_groups.sql` | Menetapkan nama Admin BPE dan Admin HRD serta kelompok admin untuk kode admin_bpe dan hrd. Penugasan profile_role, email, hash sandi, dan ID pegawai lama tidak ditulis ulang oleh migrasi ini. |
| `drizzle/0002_profile_group_status.sql`, `drizzle/meta/0002_snapshot.json` | Inventarisasi dan konversi status, lalu wajibkan nilai non-NULL dengan CHECK empat status. |
| `drizzle/0004_group_management.sql`, `drizzle/meta/0004_snapshot.json` | Status tipe grup dan tabel riwayat. |
| `drizzle/0005_hr_request_durations.sql`, `drizzle/meta/0005_snapshot.json` | Pilihan durasi per jenis, validasi permohonan per jam dan penyesuaian bobot rekap lama. |
| `drizzle/0006_hr_request_correction.sql`, `drizzle/meta/0006_snapshot.json` | Riwayat koreksi, kewajiban saldo per permohonan dan indeks ledger yang mendukung koreksi berulang. |
| `drizzle/0007_sk_attendance_policy.sql`, `drizzle/meta/0007_snapshot.json` | Kebijakan tipe, snapshot peserta dan tautan keluarga.  |
| `drizzle/0008_bor_qr_meetings.sql`, `drizzle/meta/0008_snapshot.json` | Kelas BOR, pertemuan, integritas KTB, pembatalan, roster sumber. Snapshot 0008 menjadi acuan kamus data. |
| `drizzle/0009_sk_family_application.sql`, `drizzle/meta/0009_snapshot.json` | Ikatan pengaju, keluarga dan periode SK, indeks unik serta tanggal opsional bagi orang tua tunggal. |
| `drizzle/meta/0001_snapshot.json` | Snapshot setelah migrasi katalog. Struktur fisik sama dengan baseline dan identitas snapshot menunjuk ke snapshot sebelumnya. |
| `drizzle/meta/0000_snapshot.json` | Snapshot fisik baseline. Tidak memuat dua view yang dimuat oleh skrip rilis. |
| `drizzle/hr-view.sql` | Membuat atau mengganti `hr_balance`. Satu baris per hak pada `hr_entitlement`, berisi id, employee_id, year, bucket, usable_until, available, reserved, used dan expired. Nilai saldo merupakan jumlah delta ledger, default agregat nol. |
| `drizzle/hr-directory.sql` | Membuat atau mengganti `hr_account_directory`. Join akun ke profil, left join pegawai dan kumpulkan peran HR dalam huruf kapital. Hasil meliputi id profil, account_id, user_id, email, active, must_change_password, full_name, employee_id, roles. Akun tanpa profil tidak muncul. |
| `drizzle/check-duplikat.sql` | Lima query diagnosis duplikasi pada keanggotaan keluarga, keanggotaan grup, komitmen per periode, email pengguna tanpa membedakan kapital dan keterkaitan pengguna ke profil. Pemeriksaan terpisah dari jurnal migrasi. |
| `src/db/release.ts` | Mengendalikan adopsi baseline, transaksi, pemeriksaan checksum, pembuatan view, inisialisasi dan migrasi berikutnya jika ada. |

## Perjalanan satu rilis

1. `npm run db:check` atau `npm run db:migrate` masuk melalui `release.ts`. Keduanya memerlukan koneksi PostgreSQL. Proses memulai transaksi, mengambil advisory transaction lock `721146` dan menyiapkan jurnal `drizzle_eunike.__drizzle_migrations`.
2. Bila baris baseline telah ada tetapi checksum berbeda, transaksi dihentikan. Bila belum tercatat, skrip membangun skema pembanding dalam savepoint, membaca katalog kolom, constraint, indeks dan enum, lalu mengembalikan savepoint. Setelah itu skrip menambahkan objek yang belum tersedia serta empat kolom yang telah dikenali pada `auth_account` dan `interview_schedule`. Ia memeriksa kembali bentuk objek acuan. Perbandingan hanya menuntut objek yang diharapkan, sehingga keberadaan objek ekstra tidak otomatis ditandai.
3. Pada jalur adopsi baru, kedua skrip view dijalankan. `reference-data.ts` memasok 13 peran, 3 cabang, 4 departemen dan 8 jenis cuti/izin/sakit awal. Akun ditautkan ke profil. Peran lama diimpor untuk profil yang belum dikelola dan jadwal wawancara dilengkapi ID profil. Akhir transaksi mencatat checksum.
4. Mode `--check` membatalkan transaksi. Mode biasa melakukan commit. Untuk jurnal dengan lebih dari satu entri, mode biasa melanjutkan ke migrator Drizzle. Untuk baseline yang telah tercatat, `db:check` memeriksa checksum dan menginventarisasi status `profile_group` menggunakan aturan konversi dari migrasi 0002. Penghapusan view, drift kolom setelah pemasangan, atau SQL migrasi masa depan belum terdeteksi oleh pemeriksaan itu.
5. `npm run db:deploy` melanjutkan migrasi dengan `seed.ts` dan `seed-forms.ts`. Seed pilihan menambahkan kategori yang belum ada dengan perlindungan lock, sedangkan seed formulir mengisi empat formulir bawaan yang kodenya belum ada dan menerbitkan versi pertamanya. Keduanya mempertahankan konfigurasi yang sudah diisi pengguna menurut kondisi pengecekan masing-masing.

## Memeriksa status keanggotaan sebelum pembaruan

Jalankan `npm run db:check` pada salinan basis data target. Output mencantumkan nilai asli, padanan status dan jumlah baris. Migrasi 0002 memangkas spasi di kedua ujung nilai dan membandingkan tanpa membedakan kapitalisasi. Approved, Active dan Aktif menjadi **Aktif**. Non Active, Non-Active, Non_Active, Nonactive, Inactive dan Nonaktif menjadi **Nonaktif**. Cuti serta Lulus memakai ejaan bakunya.

Jika ada NULL, teks kosong atau status lain, proses berhenti sebelum konversi 0002 ditulis. Operator dapat memeriksa distribusi dengan kueri baca berikut.

```sql
SELECT status, count(*) AS jumlah
FROM profile_group
GROUP BY status
ORDER BY status NULLS FIRST;
```

Cocokkan keanggotaan terkait dengan catatan BPE untuk menentukan status sebenarnya. Lakukan koreksi yang disetujui pada relasi terkait, ulangi `db:check` dan terapkan `npm run db:deploy` setelah hasil bersih. Nama grup “SK Sudah Lulus/Keluar” tidak menentukan apakah seseorang lulus atau keluar. Migrasi menulis kolom status dan menjaga pasangan profil–grup serta penugasan anggota, pendamping dan pengurus. Distribusi status instalasi yayasan diketahui setelah pemeriksaan pada database tujuan.

## Operasi lain

| Perintah | Dampak dan prasyarat |
| --- | --- |
| `npm run db:generate` | Membuat SQL dan snapshot dari perubahan skema. Periksa diff, FK, default data lama, dampak locking dan pembaruan view sebelum menerapkan. |
| `npm run db:seed-core`, `npm run db:seed-hr` | Mengisi master peran/cabang atau departemen/jenis cuti dengan `onConflictDoNothing`. |
| `npm run db:backfill-roles`, `npm run db:backfill-1c` | Skrip transisi terpisah. Keduanya memasukkan kembali peran dari flag/JSON lama bila peran itu belum tercatat. Menjalankannya pada akun yang pernah dicabut perannya bisa memberikan akses lama kembali. Jalur rilis utama memiliki pengecekan profil yang sudah dikelola. |
| `npm run db:create-user` | Membuat akun melalui skrip CLI dan mekanisme identitas portal. Baca `src/db/create-user.ts` sebelum pemakaian serta gunakan kredensial lokal terpisah. |
| `npm run db:import:groups -- --check`, `npm run db:import:groups` | Simulasikan lalu impor master yayasan secara eksplisit setelah migrasi. [Katalog dan aturan konflik](../modules/group.md). |
| `npm run db:demo` | Memeriksa nama DB server berakhiran `_demo` atau `_test` dan menjalankan transaksi ber-lock untuk 10 kasus SK serta 10 pegawai. Fixture parsial menyebabkan pembatalan. |
| `npm run db:expire` | Menjalankan pemrosesan kedaluwarsa saldo. Lihat `src/hr/expire.ts` dan `src/hr/leave-service.ts`. |

**Kriteria regresi untuk perubahan DB.** Pakai basis data khusus pengujian. Uji pemasangan kosong, pengulangan migrasi, keutuhan dua view, serta pembacaan data setelah migrasi. Untuk adopsi basis lama, gunakan salinan uji yang sudah disamarkan. Verifikasi penolakan checksum tidak cocok, pencocokan email ambigu, dan keberlanjutan pencabutan peran. Jangan menyimpulkan kondisi basis data yang sudah berjalan dari snapshot ini.

Migrasi 0003_absensi_anggota menambahkan absensi_sesi, absensi, absensi_alasan dan sk_wa_template. Alasan awal tersedia setelah migrasi. Nomor sesi unik per grup dan tanggal WIB. Setiap profil mempunyai maksimal satu entri per sesi.

## Manajemen Grup, edisi 9 Desember 2026

Migrasi berikutnya mempertahankan relasi profil dan grup lama, menyediakan status operasional tipe serta riwayat perubahan. Jalankan migrasi menggunakan mekanisme rilis proyek sebelum membuka modul baru. Riwayat mencatat transaksi baru sejak modul dipasang. [Panduan modul](../modules/group.md).


## Durasi pengajuan HR dan rekap historis

Migrasi 0005 menambahkan tiga flag pada `hr_leave_type`. Untuk jenis lama dan baru, `full_day` berawal aktif, sedangkan `two_hours` dan `four_hours` berawal nonaktif. Nilai `half_day` mengikuti konfigurasi sebelumnya. Jenis aktif memerlukan setidaknya satu pilihan durasi. Jenis nonaktif dapat disimpan tanpa pilihan.

Tabel `hr_request` menyimpan durasi pengajuan. Nilai segmen `H2` dan `H4` hanya berlaku untuk satu tanggal. Kolom `fraction` pada permohonan menyimpan pecahan durasi teknis, masing-masing 0,25 dan 0,5. Saldo mengikuti alokasi. Kedua segmen per jam selalu bebas potongan.

Tabel `hr_request_day` menyimpan bobot laporan untuk hari efektif. Saat memperbarui instalasi, migrasi memberi bobot 1 pada baris efektif dari pengajuan pribadi setengah hari tanpa alokasi. Jika ada alokasi, bobot awal tetap digunakan. Keputusan ini memakai `hr_allocation` pada pengajuan terkait sehingga perubahan konfigurasi jenis setelah pengajuan tidak mengubah klasifikasinya. Riwayat yang sudah dibatalkan tetap mengikuti filter status saat ditampilkan. Permohonan lama yang pernah disetujui terpisah pada tanggal yang sama masing-masing tetap memiliki riwayat dan kontribusinya. Validasi satu izin aktif berlaku saat mengirim pengajuan berikutnya.

Untuk memeriksa hasil, pilih satu permohonan setengah hari tanpa alokasi dan satu dengan alokasi pada basis uji. Bandingkan durasi permohonan, bobot per tanggal di laporan, serta mutasi saldo sebelum dan sesudah migrasi. Permohonan lama berstatus menunggu memiliki bobot laporan ketika keputusan persetujuan dibuat. Jalankan rilis dan aplikasi baru secara berurutan agar penulis data versi lama tidak menambahkan baris dengan aturan sebelumnya.

Suite `npm run test:hr:db` juga menjalankan `tests/hr/durations-migration.integration.ts`. Skenario ini menerapkan SQL 0005 pada tabel sementara dengan pengajuan lama, memeriksa bobot efektif serta alokasi, lalu memeriksa kedua durasi baru dan penolakan H2 lintas tanggal.


## Migrasi 0006 dan saldo koreksi

Sebelum pembaruan, buat cadangan dan periksa pemulihannya. Pada salinan basis data lama, jalankan `npm run db:check`, lalu `npm run db:migrate` pada instalasi tujuan yang ditetapkan. Jalankan migrasi sebelum membuka lalu lintas ke build aplikasi baru. Tabel `hr_request_correction` dan `hr_correction_charge` mulai kosong. Permohonan yang sudah ada memperoleh riwayat koreksi saat benar-benar dikoreksi.

Nomor versi per permohonan bersifat unik pada riwayat. Indeks unik parsial `hr_ledger_uq` tetap menjaga keunikan peristiwa lama. Peristiwa `CORRECTION_CHARGE`, `CORRECTION_REFUND` dan `CORRECTION_SETTLE` dapat muncul beberapa kali untuk perubahan yang sah. Hitung kekurangan dari kewajiban efektif dikurangi porsi yang sudah didanai, dan baca saldo yang tersedia melalui kueri layanan HR. Agregat per hak dalam view `hr_balance` hanya mencakup dana yang sudah dibukukan pada hak tersebut.

Uji penerbitan ulang jatah bebas, pengiriman koreksi dari dua tab, dan saldo setelah periode lama kedaluwarsa. Jika ada masalah setelah menerima perubahan baru, hentikan penulisan serta rekonsiliasi riwayat koreksi sebelum menjalankan [prosedur pemulihan](../operations/runbook.md). Simpan aplikasi, skema dan data pada versi yang konsisten.

## Migrasi 0007 dan sesi yang telah berjalan

Pasang `0007_sk_attendance_policy.sql` melalui mekanisme rilis Drizzle. Periksa SQL, entri jurnal dan snapshot 0007 bersama. Konfigurasi merujuk UUID tipe. UUID memilih pengaturan awal bagi Balita, Anak Kecil dan Anak Besar. Setiap tipe menerima perubahan konfigurasi oleh Super Admin, termasuk ketiga tipe tersebut. Ketika grup berganti tipe, sistem membaca konfigurasi efektif tipe tujuan. Sesi menyimpan kebijakan efektif saat dibuka. Baris sesi yang sudah ada tetap berisi NULL untuk kebijakan ini. Pembaca laporan mengenali format lama dan menggunakan rekaman peserta yang sudah tersimpan. Nama orang tua, guru dan tamu masa lalu tidak dapat dipulihkan dari profil keluarga terkini.

Kolom `profile_group.auto_companion` membedakan penugasan dari alur otomatis. Penugasan lama/manual dipertahankan. Migrasi struktur tidak menjalankan rekonsiliasi keluarga. Super Admin meninjau dan mengonfirmasi dampak dari [Manajemen Grup](../modules/group.md). Uji pemasangan kosong, migrasi dari 0006 dengan sesi dan peran sintetis, migrasi berulang, dua sesi pada hari WIB yang sama dan semester yang memuat dua format. Bandingkan peserta, versi/status, riwayat, angka laporan dan ekspor sebelum dan sesudah. Periksa hostname lokal serta nama database aktual berakhiran `_test` sebelum memulai. Verifikasi aplikasi pada instalasi yayasan merupakan proses terpisah.

Dua pengaturan berlaku mandiri. `track_companions` membutuhkan konteks kelas anak. `split_officers` membutuhkan penyertaan pengurus. Kelas anak dengan pendamping dapat menyertakan guru dalam matriks gabungan atau terpisah, atau memakai Anak saja. Mode pada sesi baru tersimpan sebagai satu snapshot utuh.

## Migrasi 0008 untuk kelas BOR, QR dan batas KTB

Pasangkan migrasi 0008 dengan jurnal dan snapshot rilis. Kelas, pilihan relasi pesertanya dan petugas kelas memiliki tabel tersendiri. Pertemuan lintas grup mempunyai induk `sk_meeting`. Kolom baru pada sesi dan peserta dapat kosong untuk rekaman sebelum migrasi. Pembatalan mengisi waktu, petugas dan alasan serta menulis audit transaksi. Sesi dan kehadiran lama tidak dikonversi ke QR atau BOR.

Sebelum menerapkan batas KTB Kelompok, tinjau profil yang mempunyai beberapa penempatan aktif pada grup aktif dari UUID tipe tersebut. Penempatan pendamping murni tidak menghabiskan slot. Selidiki rangkap anggota/pengurus bersama pengelola grup sebelum mengubah data. Uji upgrade 0007 dengan konflik nyata sintetis, lalu ulangi dengan data yang disepakati dalam basis lokal terisolasi `_test`. Bandingkan snapshot, status tiap sesi, rekap semester dan ekspor sebelum serta sesudah. [Aturan KTB](../modules/group.md#penempatan-ktb-kelompok).

PostgreSQL menyimpan `group.active_ktb` sebagai kolom turunan. Trigger dan FK komposit menyesuaikan `profile_group.group_active_ktb` ketika sumber atau status grup berubah. Kolom turunan `active_ktb_profile_id` dilindungi UNIQUE DEFERRABLE INITIALLY DEFERRED agar perpindahan dalam satu transaksi dapat selesai sebelum pemeriksaan final. Preflight menolak database dengan dua penempatan aktif dan menampilkan ID profil terkait. Pada tabel besar, siapkan waktu pemeliharaan untuk kolom tersimpan dan validasi FK.

## Migrasi 0009 untuk Pendaftaran Anak

Terapkan sebelum memulai aplikasi. `visi_misi` menambah tiga UUID opsional dengan FK ke `family`, `profile` dan `setting`. CHECK `visi_misi_member_context` mewajibkan ketiganya lengkap atau seluruhnya kosong. `visi_misi_family_period_uq` menjamin satu pengajuan Member per keluarga dan periode. Beberapa baris publik lama dengan NULL tetap valid. Tiga kolom tanggal orang tua atau pernikahan menerima NULL untuk formulir satu orang tua. Tidak ada perubahan sandi, konversi massal atau pengisian relasi dengan tebakan nama.

Uji pemasangan baru dan peningkatan dari skema 0008 pada PostgreSQL lokal. Periksa `npm run db:deploy`, `npm run db:check` serta `python3 tools/database_docs.py --check` dan [bukti Tahap 0](../qa/tahap-0.md). Pemulihan data memerlukan cadangan konsisten sebelum pembaruan.
