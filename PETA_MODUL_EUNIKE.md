# Eunike SuperApp | Peta modul dan panduan pengembangan

## Pendaftaran Anak di portal Member

[Alur dan akses](docs/modules/pendaftaran-sk.md) → [aktivasi](docs/modules/aktivasi.md) → [pendamping serta perpindahan kelas](docs/modules/group.md). [Keputusan Tahap 0 dan hasil pengujian](docs/qa/tahap-0.md) mencakup kontrak satu pengaju, data anak, keamanan jawaban dan riwayat keluarga. Kode portal berada di `src/app/portal/pendaftaran-anak/`. Resolusi identitas memakai `src/lib/sk-household.ts` dan relasi terverifikasi yang juga dipakai absensi.

## Absensi keluarga dan laporan per tipe grup

[Kebijakan per tipe dan rekonsiliasi keluarga](docs/modules/group.md), [penempatan orang tua saat aktivasi](docs/modules/aktivasi.md) dan [pencatatan serta laporan per kelompok peserta](docs/modules/absensi-anggota.md) mengikuti pengaturan awal berdasarkan UUID tipe grup dan perubahan yang disimpan Super Admin untuk setiap tipe. Sesi lama mempertahankan peserta dan perhitungan historis. [Uji penerimaan](docs/qa/absensi-keluarga.md).

## Koreksi izin dan saldo cuti

[Alur Atasan 1 serta dampak pada rekap dan kuota tahunan](docs/qa/koreksi-izin-atasan.md).

Revisi HR dan portal HP. [Aturan durasi, bobot laporan, navigasi berdasarkan peran, migrasi dan skenario uji](docs/qa/durasi-izin-dan-portal.md).

## Tampilan administrasi, 11 Desember 2026

Untuk modul baru atau penyesuaian Admin, gunakan [buku panduan UI/UX](docs/ui-ux/Pedoman_UI_UX_Admin.md) dan [catatan pengujian per rilis](docs/qa/implementasi-pedoman-admin.md). Panduan memuat contoh direktori, rekap, pengaturan dan dua alur absensi SK.

## Pembaruan 10 Desember 2026

[Beranda desain 03, biodata mandiri, direktori keluarga dan pengurutan Admin](docs/qa/portal-profil-direktori.md).

Super Admin dapat menelusuri keluarga beserta keanggotaan grup per profil dan menyaring akun menurut peran efektif. Operasi arsip grup dan penonaktifan tipe mempertahankan referensi historis. [Alur keluarga](docs/modules/keluarga.md) · [Filter akun](docs/modules/identitas.md).

## Pembaruan 9 Desember 2026

Portal Admin kini menyediakan Manajemen Grup untuk operasi keanggotaan, penugasan pengurus, grup dan tipe. [Panduan modul](docs/modules/group.md) · [Checkpoint pengujian](docs/CHECKPOINT_MANAJEMEN_GRUP.md).

## Pembaruan 8 Desember 2026

[Absensi Anggota SK](docs/modules/absensi-anggota.md) mencakup sesi spontan per grup, pencatatan oleh pengurus dan laporan semester untuk BPE serta Super Admin. Super Admin mengelola pilihan alasan dan template pesan dari Pengaturan. Kalender HP menampilkan daftar agenda sebulan. Rincian pengujian tersedia di [checkpoint lokal](docs/CHECKPOINT_ABSENSI_ANGGOTA.md).

## Pembaruan 3 Desember 2026

| Area | Rute dan fungsi |
|---|---|
| Identitas dan profil | Pintu Member, Staff dan Admin membaca akun yang sama. Profil dan ganti sandi di HP. Admin BPE dan Admin HRD memiliki kelompok Admin dengan hak berbeda dari Super Admin. |
| SK | BPE seluruh cabang. Absensi calon SK di bagian Member pada HP, administrasi SK di desktop, akun orang tua terkait aktivasi. Akun Staff yang cocok dipakai kembali. |
| Kalender | Kalender pribadi dan Admin memproyeksikan wawancara, sesi absensi calon SK dan ketidakhadiran sesuai peran. Modul mendatang seperti jadwal kelas Member wajib memenuhi kontrak kalender. |
| HR | Kartu Staff **Cuti, Sakit, dan Izin** membuka layanan pribadi. Persetujuan di HP mengikuti penugasan Atasan 1 atau izin HRD lintas unit. Rekap dan ekspor HRD tersedia di desktop. |

Lihat [panduan rilis](docs/CHECKPOINT_PORTAL_KALENDER.md), [panduan kalender](docs/modules/kalender.md) dan [skenario penerimaan](docs/qa/portal-kalender.md). Keputusan tahap sebelumnya tersedia pada [checkpoint SK](docs/CHECKPOINT_SK.md), [checkpoint akun](docs/CHECKPOINT_AKUN_DAN_TEMPLATE.md) dan [checkpoint dua template](docs/CHECKPOINT_DUA_TEMPLATE.md).

## 1. Posisi aplikasi saat ini

Empat modul bisnis tersedia dalam source. Pendaftaran Sahabat Kristus dan HR Cuti, Izin & Sakit menyediakan jadwal ke kalender bersama. Absensi Anggota SK mencatat sesi langsung di grup. Manajemen Grup mengelola katalog, penempatan dan penugasan pengurus. Home dan Profil tersedia bagi akun yang masuk melalui pintu Member atau Staff. Istilah “tersedia” di bawah berarti ada halaman dan logika aplikasi dalam source. Penerimaan pengguna dan pengoperasian di VPS harus dicatat tersendiri.

| Layanan | Status dalam source | Yang dapat dilakukan atau yang masih kurang | Titik masuk untuk verifikasi |
|---|---|---|---|
| [Pendaftaran SK](docs/modules/pendaftaran-sk.md) | Tersedia | Visi Misi, keputusan keluarga, pendaftaran, isian orang tua/referensi, penjadwalan dan hasil wawancara, absensi, keputusan BPE, pilihan grup pada biodata tiap anggota serta peninjauan dan aktivasi keluarga dari halaman Daftar Ulang, serta ekspor CSV. Panduan terkait meliputi [wawancara](docs/modules/wawancara.md), [absensi calon per pasangan](docs/modules/absensi-sk.md) dan [aktivasi keluarga](docs/modules/aktivasi.md). | `src/app/(user)`, `src/app/(staff)/wawancara`, `src/app/admin/pendaftaran`, `src/app/admin/daftar-ulang` |
| Absensi Anggota SK | Tersedia di source lokal | Pertemuan langsung, peserta per profil, rekap per semester. | [Panduan modul](docs/modules/absensi-anggota.md) |
| [HR Cuti, Izin & Sakit](docs/modules/cuti.md) | Tersedia | Pengajuan, pratinjau hari dan saldo, persetujuan Atasan 1, antrean HRD, bukti privat, keputusan, kalender, kebijakan, cuti wajib dan [rekap bulanan seluruh pegawai beserta ekspor Excel](docs/modules/cuti.md#rekap-bulanan-dan-ekspor-excel). Dari delapan jenis bawaan, hanya cuti tahunan yang aktif saat instalasi awal. Lihat juga [data pegawai](docs/modules/pegawai.md) dan [pengaturan HR](docs/modules/pengaturan-hr.md). | `src/app/hr`, `src/hr/leave-service.ts`, `src/hr/admin-service.ts`, `tests/hr` |
| Identitas dan layanan bersama | Digunakan lintas modul | Login, sesi, ganti sandi, profil dan peran. Notifikasi dalam aplikasi dan audit sudah dipakai HR. Cakupan audit pada modul lain perlu diperiksa per aksi. | `src/lib/auth.ts`, `src/lib/portal-roles.ts`, `src/hr/auth.ts`, `src/db/schema-core.ts` |
| Kalender lintas modul | Tersedia | Agenda terdekat di Home, kalender pribadi dan kalender Admin. Operasi jadwal tetap berada di modul pemilik. Tabel sumber dan cakupan peran mengikuti [kontrak kalender](docs/calendar.md). | [Modul Kalender](docs/modules/kalender.md), `src/calendar/events.ts`, `tests/calendar/calendar.integration.ts` |
| [Form Builder](docs/modules/form-builder.md) | Fitur pendukung SK | Definisi pertanyaan, versi, publikasi dan penyimpanan jawaban. Respons menggunakan jenis subjek SK. Perlu desain tambahan sebelum dipakai untuk konseling atau evaluasi. | `src/app/admin/setting/form`, `src/lib/forms-db.ts`, `src/db/schema-forms.ts` |
| [Persembahan anak](docs/modules/persembahan.md) | Tersedia terbatas | Komitmen per anak dan semester, status, ubah nominal, salin periode sebelumnya. Pembayaran aktual, rekonsiliasi dan pelaporan keuangan menyeluruh masih terbuka. | `src/app/admin/persembahan/actions.ts`, `persembahan` |
| Direktori keluarga | Tersedia di portal Admin | Super Admin menelusuri alamat dan tanggal pernikahan keluarga, tanggal lahir anggota, seluruh kolom profil dan grup per anggota. Akses hanya baca. | [Panduan direktori keluarga](docs/modules/keluarga.md) |
| Manajemen Grup | Tersedia | Admin BPE dan Super Admin mengelola anggota. Super Admin mengelola grup, tipe dan pengurus. Perubahan dapat ditelusuri per grup. | [Panduan Manajemen Grup](docs/modules/group.md) |
| [Kelas BOR](docs/modules/event-bor.md) | Tersedia | Kelas lintas grup dengan pemilihan relasi peserta dan petugas kelas. Satu presensi per baris orang dan grup asal. | `bor_class`, `bor_class_member`, `bor_class_officer`, `sk_meeting` |
| [Pertemuan massal dan pindai QR](docs/modules/pertemuan-qr.md) | Tersedia | Super Admin menyiapkan sasaran dan jendela WIB. Peserta mencatat profil sendiri, pengurus dapat mencatat untuk grup yang ditugaskan. | `sk_meeting`, `absensi_sesi`, `absensi` |
| [Evaluasi staf](docs/modules/evaluasi.md) | Skema tersedia | Dua tabel menyimpan evaluasi per pegawai/periode, penilai, tujuan, bobot dan rating. Belum ditemukan halaman untuk menyusun, mengajukan dan memfinalkan evaluasi. | `hr_evaluation`, `hr_evaluation_item`, `src/db/schema-hr.ts` |
| [Konseling](docs/modules/konseling.md) | Menu dan peran tersedia | Peran `konselor` dan `konselor_admin` disiapkan. Kartu membuka maintenance. Pengajuan, penugasan konselor, sesi dan pencatatan kasus belum ditemukan. | `src/db/reference-data.ts`, `src/app/admin/home/page.tsx` |
| Profil mandiri | Tersedia di HP | Tab Profil menyediakan edit biodata pribadi, foto, informasi administrasi dan ganti sandi. Data keluarga dan kepegawaian dikelola lewat modul masing-masing. | [Modul Profil](docs/modules/profil.md), `src/app/profil/page.tsx`, `src/app/password/page.tsx` |
| [Keuangan penuh](docs/modules/keuangan.md) | Dalam rencana | Peran `finance` dan komitmen persembahan tersedia. Jenis transaksi, sumber bukti, proses verifikasi dan format laporan perlu ditentukan bersama Finance. | `src/db/reference-data.ts`, `src/db/schema-admin.ts` |

**Batas HR yang perlu tetap tercatat.** Persetujuan Atasan 2, impor riwayat pegawai/saldo, prorata individu, koreksi historis di luar izin per jam yang disetujui serta revisi batch cuti wajib merupakan pengembangan lanjutan. Tautan WhatsApp SK disiapkan untuk dibuka petugas. Pengiriman pesan otomatis serta uji penerimaan tautan dari HP setelah deployment adalah pekerjaan tersendiri.

## 2. Cara membaca basis data

Aplikasi menggunakan satu PostgreSQL dengan Next.js App Router. Enam berkas skema terdaftar di `drizzle.config.ts`. Migrasi dasar `drizzle/0000_unified_hr.sql` memuat **57 tabel**. Dua view tambahan diinstal melalui `drizzle/hr-view.sql` dan `drizzle/hr-directory.sql`. Migrasi 0003 menambah `absensi`, `absensi_sesi`, `absensi_alasan` serta `sk_wa_template`. Migrasi 0004 menambah `group_history`. Snapshot 0004 mencatat **62 tabel aplikasi**. Snapshot 0007 mencakup **67 tabel aplikasi**, termasuk kebijakan tipe grup, hubungan keluarga per sesi dan kunjungan tamu. Snapshot 0008 menambahkan empat tabel menjadi **71 tabel** serta merekam asal peserta BOR dan pertemuan massal. [Kamus data](docs/database/data-dictionary.md) dan [riwayat migrasi](docs/database/migrations.md) menjadi acuan struktur saat ini. Tabel di bawah menggambarkan migrasi dasar.

**Referensi Xano.** Struktur lama menjadi acuan untuk memahami kebutuhan modul berikutnya. Contoh yang terdokumentasi adalah pilihan grup per orang pada [aktivasi keluarga](docs/modules/aktivasi.md). ZIP ini tidak menyertakan ekspor skema asli Xano. Untuk memetakan modul baru, telusuri tabel PostgreSQL beserta aksi yang membacanya dan konfirmasikan perbedaan dengan acuan Xano jika tersedia.

| Berkas di src/db | Jumlah | Objek fisik pada migrasi dasar |
|---|---:|---|
| schema-admin.ts | 4 | `attendance_session`, `attendance_record`, `daftar_ulang`, `persembahan` |
| schema-auth.ts | 4 | `auth_account`, `login_limit`, `auth_session`, `interview_schedule` |
| schema-core.ts | 5 | `role`, `profile_role`, `sk_cabang`, `notification`, `audit_log` |
| schema-forms.ts | 6 | `form`, `form_version`, `form_section`, `form_question`, `form_response`, `form_answer` |
| schema-hr.ts | 18 | `hr_department`, `hr_employee`, `hr_assignment`, `hr_reporting_line`, `hr_calendar_year`, `hr_calendar_day`, `hr_policy`, `hr_leave_type`, `hr_entitlement`, `hr_request`, `hr_request_day`, `hr_allocation`, `hr_leave_ledger`, `hr_decision`, `hr_attachment`, `hr_mandatory_batch`, `hr_evaluation`, `hr_evaluation_item` |
| schema.ts | 20 | `user`, `profile`, `family`, `profile_family`, `group_type`, `group`, `profile_group`, `event_type`, `event`, `event_group`, `setting`, `visi_misi`, `registration_sk`, `registration_sk_children`, `registration_sk_parents`, `registration_sk_reference`, `registration_sk_interviewer`, `jadwal_calon_sk`, `absensi_calon_sk`, `message_log` |

### Relasi penting untuk modul baru

| Kebutuhan | Relasi dan aturan pemakaian |
|---|---|
| Mengenali pelaku | `auth_session.account_id → auth_account.id`. Akun login mengarah ke orang melalui `auth_account.profile_id → profile.id`. Gunakan `src/db/account-identity.ts` untuk memahami rekonsiliasi akun. Periksa identitas penerima sebelum menulis notifikasi karena `notification.user_id` menunjuk ke `user.id` melalui `profile.user_id`. |
| Menentukan akses | `profile_role(profile_id, role_code) → profile, role`. Portal lama masih membaca pemetaan peran di `src/lib/portal-roles.ts`. Label portal lama `karyawan` terkait akses admin BPE, sedangkan kode peran HR `karyawan` menandai fungsi kepegawaian. Gunakan pemeriksaan izin pada server dan batasi data berdasarkan penugasan orang tersebut. |
| Menghubungkan keluarga dan grup | `profile_family` menghubungkan orang dengan keluarga, sedangkan `profile_group` menghubungkan orang dengan grup. Pasangan `(profile_id, group_id)` unik. Aktivasi keluarga lama pada Tahap 1 mempertahankan ID orang tua. Perubahan keanggotaan grup harus memakai profil yang sama. |
| Menghubungkan kegiatan | `event_group` menghubungkan `event` dan `group`. Untuk fitur penautan event, tentukan apakah satu pasangan hanya boleh tercatat sekali. Periksa duplikasi lama sebelum menambah batasan unik. |
| Membangun layanan pegawai | Gunakan `hr_employee.id` untuk urusan kepegawaian. `hr_account_directory` membantu membaca identitas dan peran. `hr_balance` menyediakan tampilan saldo cuti. Cabang SK dan departemen HR adalah dua pengelompokan yang berbeda. |
| Membaca data SK historis | Beberapa struktur mendeskripsikan proses yang serupa. Halaman absensi saat ini menulis ke `attendance_session` dan `attendance_record`. Penjadwalan pewawancara saat ini menggunakan `interview_schedule`. Telusuri semua pembaca dan penulis sebelum memindahkan data dari tabel lain yang namanya mirip. |

## 3. Perbaikan yang paling bernilai

| Prioritas | Alasan dari source | Tindakan dan bukti selesai |
|---|---|---|
| 1. Uji akses bukti pembayaran SK | Halaman detail pendaftaran membuat tautan `/api/files/…`. Pada snapshot yang diperiksa, tidak ditemukan route unduh yang menanganinya. Ini temuan inspeksi kode. | Unggah PDF sintetis dari pendaftaran dan buka **Lihat file** pada build target sebagai BPE. Jika gagal, sediakan unduhan melalui pemeriksaan sesi dan hak akses pada server. Uji file ada, file hilang, dan akses dari akun tanpa penugasan. |
| 2. Periksa menu setiap peran | Home mobile menampilkan pekerjaan Member lalu Staff. Pada desktop, Admin BPE dan Super Admin melihat kartu Manajemen Grup serta kartu Konseling yang masih dalam pengembangan. | Saat menambah layanan, uji tautan, status dan hak server dengan akun tunggal serta akun rangkap. Ikuti [panduan navigasi](docs/ui-ux/design-and-navigation.md). |
| 3. Tegaskan kepemilikan data serta cakupan peran | Akun, profil, pegawai dan keluarga memiliki pengenal berbeda. Pengurus A bisa saja juga menjadi anggota atau pegawai. | Untuk tiap aksi catat pemilik data, siapa yang boleh melihat, siapa yang boleh mengubah, dan cakupan grup/cabang/penugasan. Uji akses lintas grup dan akun dengan dua peran. Cocokkan setiap perubahan keanggotaan dengan riwayat yang dicatat di `group_history`. |
| 4. Uji migrasi pada dua kondisi | `src/db/release.ts` memeriksa checksum migrasi dasar. `db:check` melakukan rollback pada pemeriksaan awal. Migrasi lanjutan dijalankan pada mode penerapan. | Tambahkan migrasi baru jika struktur perlu berubah. Pertahankan baseline yang sudah dipakai instalasi. Uji instalasi kosong dan upgrade salinan rilis lama melalui `db:migrate`. Bandingkan jumlah keluarga, relasi grup, dan saldo HR sebelum/sesudah. |
| 5. Gunakan hasil UAT sebelum membuka modul lebih luas | Tahap 1 sudah memiliki pengujian lokal. Format nama, kontak, dan relasi dari data lama yayasan masih perlu contoh nyata yang dianonimkan. | Minta BPE memeriksa satu keluarga baru, anak kedua pada keluarga lama, dan dua keluarga yang namanya serupa. Catat hasil serta siapa yang memverifikasi di matriks UAT. |

## 4. Modul yang sebaiknya dibuat berikutnya

Penerimaan Manajemen Grup mencakup kesinambungan daftar hadir dan batas kewenangan Admin BPE. [Checkpoint rilis](docs/CHECKPOINT_MANAJEMEN_GRUP.md).

| Urutan usulan | Target pertama yang bisa dipakai | Keputusan operasional yang diperlukan |
|---|---|---|
| 1. UAT Manajemen Grup | Jalankan skenario anggota, pengurus, tipe dan arsip di staging. | Catat temuan operasional serta keputusan penerimaan yayasan. |
| 2. Event | Jadwal kegiatan per grup dengan tanggal dan penanggung jawab sesuai kebutuhan yang disepakati. | Siapa menjadwalkan, apakah gabungan lintas grup diperbolehkan dan apakah kehadiran dicatat per orang. Periksa [alur kelas BOR](docs/modules/event-bor.md) untuk kegiatan yang memerlukan presensi berbasis grup asal. |
| 3. Evaluasi staf | Satu pegawai, satu periode dan satu penilai sampai hasil final. | HRD menetapkan skala rating, aturan bobot, pihak yang melihat nilai, dan kapan hasil dikunci. Bisa didahulukan bila ini kebutuhan paling mendesak. |
| 4. Konseling dan Keuangan | Tetapkan satu alur untuk masing-masing. Contohnya penugasan konselor untuk Konseling, atau verifikasi penerimaan aktual untuk Keuangan. | Konseling memerlukan aturan akses catatan kasus. Finance perlu membedakan komitmen, penerimaan uang, koreksi dan bukti yang diterima. |

## 5. Cara melanjutkan di sesi Codex lain

1. Gunakan rilis yang memuat [checkpoint portal dan kalender](docs/CHECKPOINT_PORTAL_KALENDER.md). Periksa keberadaan `docs/CHECKPOINT_SK.md`, `src/lib/sk-activation.ts` dan `tests/sk/activation.integration.ts`. Jika berkas itu tidak ada, cocokkan versi source dengan pemilik proyek sebelum mengubah aktivasi.
2. Baca `README.md`, checkpoint SK, `docs/RUNBOOK_INTEGRASI_HR.md`, definisi skema terkait, lalu aksi yang sudah menulis tabel tersebut. Untuk Group, ikuti `src/app/admin/group/` ke `src/group-management/service.ts` dan `queries.ts`. Aktivasi awal keanggotaan keluarga ditangani oleh `src/lib/sk-activation.ts`.
3. Pertahankan keputusan produk Tahap 1. Keluarga yang menunda atau berhenti cukup menyimpan keputusan. Draf dibersihkan per formulir. Usia lima tahun ke bawah menjadi keterangan. Pemakaian keluarga lama otomatis mensyaratkan kedua nama orang tua cocok dalam satu keluarga dan minimal satu kontak sesuai. Kasus lain diperiksa admin.
4. Untuk verifikasi gunakan Node.js 24 dan PostgreSQL 17. Ikuti konfigurasi README. Jalankan `npm ci --legacy-peer-deps`, `npm run typecheck`, `npm run test:hr` dan `npm run build`. Untuk integrasi, gunakan database khusus berakhiran `_test` dan direktori bukti sementara. Jalankan `db:deploy`, lalu `test:hr:db` **sebelum membuat akun uji lain**, kemudian `test:sk:db`. Gunakan awalan `npm run` untuk setiap skrip. Tambahkan uji khusus perubahan modul.
5. Pada setiap perubahan perbarui dokumen modul dan acuan terdampak bersama implementasi. Catat hasil uji dan hal yang perlu diuji pengguna. Daftarkan modul baru di peta ini serta registry dokumen sesuai [aturan sinkronisasi](docs/development/documentation-sync.md). Untuk modul berjadwal perbarui juga [kontrak kalender](docs/calendar.md).

**Pesan siap salin ke Codex berikutnya**

> Baca AGENTS.md, README.md, PETA_MODUL_EUNIKE.md dan catatan serah terima rilis Admin yang ditautkan di README. Verifikasi versi proyek dan alur yang sudah memakai tabel terkait. Modul pilihan saya adalah [isi nama modul]. Kerjakan langkah pertama yang disepakati. Gunakan profil, peran dan relasi yang sudah ada. Untuk kebijakan bisnis yang belum diputuskan, jelaskan keputusan yang dibutuhkan. Akhiri dengan catatan perubahan, hasil uji aktual dan checkpoint lanjutan di dalam repo.

**Dasar pemeriksaan inventaris awal 30 November.** Inventaris skema, halaman dan aksi berasal dari ZIP source HR serta paket dokumentasi Eunike. Perubahan SK mengacu pada hasil verifikasi Tahap 1 yang tercatat pada sesi pengembangan sebelumnya. Seluruh 57 nama tabel dicocokkan antara deklarasi Drizzle dan migrasi dasar. Sesi penyusunan dokumen ini berupa pemeriksaan source. Tidak ada koneksi ke database produksi, penerapan migrasi, atau pengujian runtime baru.
