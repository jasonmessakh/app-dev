# Changelog

## 15 Desember 2026 · Tahap 0

- Portal Member menampilkan Pendaftaran Anak, hak pengaju dan progres setiap anak. Satu keluarga dapat mendaftarkan dua anak dalam satu pengajuan. Satu periode tidak menerima dua pengajuan Member dari keluarga yang sama.
- Pilihan Ya atau Tidak menentukan anak yang diteruskan. Usia di bawah lima tahun hanya keterangan. Daftar ulang menawarkan SK Anak Balita dan memakai kebijakan pendamping admin.
- Penambahan anak memakai keluarga semula tanpa membuat akun atau mengganti grup pribadi orang tua. Akun Member baru memakai sandi awal MM-DD-YYYY dan wajib menggantinya.
- [Migrasi 0009](docs/database/migrations.md), [skenario dan hasil uji](docs/qa/tahap-0.md), dokumentasi yayasan, petunjuk agen dan keterampilan pengembangan ikut diperbarui.

## 12 Desember 2026 · Kelas BOR, pertemuan massal dan QR

Kelas BOR mencatat status pada relasi orang dan grup asal yang dipilih. Pertemuan massal memakai jendela WIB dan QR untuk satu profil yang berhak. Super Admin dapat membatalkan salah pertemuan dengan alasan, sambil mempertahankan catatan kehadiran. Satu profil dapat terdaftar sebagai anggota atau pengurus aktif pada satu KTB Kelompok yang aktif. [Kelas BOR](docs/modules/event-bor.md) · [Pertemuan dan pemindai](docs/modules/pertemuan-qr.md) · [UAT](docs/qa/bor-pertemuan-qr.md).

## 12 Desember 2026 · Kebijakan absensi per tipe grup

Daftar hadir dan laporan semester membedakan anak, guru, orang tua dan tamu sesuai pengaturan tipe grup. Aktivasi Balita menghubungkan orang tua dengan grup anak. Super Admin dapat meninjau keluarga lama dan mengubah semua tipe, termasuk tiga tipe resmi SK anak. Kebijakan awal mengikuti UUID tipe sampai ada perubahan. Di kelas anak, Super Admin dapat menggabungkan atau memisahkan laporan guru maupun memilih Anak saja, sambil mempertahankan pencatatan keluarga. Sesi berikutnya memakai kebijakan efektif tipe tujuan. [Panduan absensi](docs/modules/absensi-anggota.md) · [Migrasi dan data lama](docs/database/migrations.md) · [Skenario verifikasi](docs/qa/absensi-keluarga.md).

## 11 Desember 2026 · Koreksi izin per jam oleh Atasan 1

Atasan yang menyetujui izin 2 atau 4 jam dapat mengoreksinya menjadi cuti setengah hari atau sehari penuh pada tanggal kejadian. Perubahan mencakup riwayat, notifikasi, saldo minus khusus koreksi dan pelunasan melalui kuota bebas. [Panduan dan verifikasi](docs/qa/koreksi-izin-atasan.md).

## 11 Desember 2026 · Tampilan operasional seluruh ruang Admin

Nama keluarga, grup dan profil mengikuti pola tautan objek. Kelola, Isi absen, lampiran dan rincian laporan menggunakan kontrol dengan fokus yang terlihat. Laporan Absensi Anggota SK memakai aksi utama biru. Rekap HRD mempertahankan susunan laporan dan pengurutan nama di dalam departemen. Agen pengembangan memakai [buku UI/UX edisi 2](docs/ui-ux/Pedoman_UI_UX_Admin.md) dan [catatan cakupan rilis](docs/qa/implementasi-pedoman-admin.md).

## 11 Desember 2026 · Implementasi pedoman Admin

Judul kolom menampilkan dua panah dan penanda arah aktif. Pendaftaran SK memakai tautan Detail berbingkai. Nama keluarga dan nama anggota dapat dipilih dengan hover abu-abu atau fokus keyboard. Rekap bulanan HRD hanya mengurutkan nama dalam departemen. Formulir Jenis Pengajuan menampilkan seluruh aturan beserta contoh potongan dan nilai rekap untuk setiap durasi. [Cakupan dan bukti uji rilis](docs/qa/implementasi-pedoman-admin.md).

## 11 Desember 2026 · Pelaporan admin

Pendaftaran SK mendapat navigasi halaman dan CSV sesuai status. Rekap HRD menyimpan filter di URL dan menampilkan cakupan ekspor Excel. Pemeriksaan dokumentasi, sintaks berkas yang berubah, dua uji serialisasi CSV dan lima skenario ekspor dengan data sintetis lulus. Build, uji PostgreSQL dan pemeriksaan visual di peramban masih perlu dijalankan pada lingkungan aplikasi.

## 11 Desember 2026 · Durasi izin dan portal per peran

Revisi HR dan portal HP. [Aturan durasi, bobot laporan, navigasi berdasarkan peran, migrasi dan skenario uji](docs/qa/durasi-izin-dan-portal.md).

Paket testing lintas modul 2027 memakai database latihan baru. Lihat [panduan akun, pemasangan dan laporan](docs/DEMO_TESTING_2027.md).

## 10 Desember 2026 · Beranda, biodata dan daftar Admin

Beranda menggunakan desain 03, pintasan sesuai peran dan navigasi bawah bersama Kalender dan Profil. Member serta Staf dapat mengubah biodata pribadi dan foto, serta mengganti sandi. Super Admin dapat melihat alamat dan tanggal pernikahan keluarga, tanggal lahir anggota dan seluruh kolom profil. Daftar Admin mendukung pengurutan. [Perilaku, batas akses dan verifikasi](docs/qa/portal-profil-direktori.md).

## 10 Desember 2026 · Serah terima untuk pengembangan modul

Panduan pengembangan kini mengacu pada rilis Admin, dengan jalur terpisah untuk pendaftaran, grup, absensi anggota, keluarga dan HR. Pemeriksaan dokumentasi memeriksa tautan ke panduan modul. Perhitungan dan ekspor laporan semester anggota masuk ke `check:local`. Dua tes integrasi absensi dan laporan anggota dapat dijalankan bersama melalui `test:sk:member-db`. Konfigurasi Compose standar memakai `APP_URL` yang ditetapkan operator untuk tautan keluarga. [Serah terima pengembangan 10 Desember](docs/qa/baseline-admin-2026-12-10.md).

## 10 Desember 2026 · Direktori keluarga dan katalog Admin

Super Admin dapat mencari keluarga, menelusuri anggotanya dan melihat keanggotaan grup per profil. Daftar akun dapat difilter menurut peran aplikasi efektif. Pengelola dapat memeriksa penggunaan tipe dan dampak arsip sebelum mengubah status katalog. Rilis ini memakai skema yang ada dan mempertahankan referensi lama. [Direktori keluarga](docs/modules/keluarga.md) · [Akun dan peran](docs/modules/identitas.md) · [Manajemen Grup](docs/modules/group.md).

Hasil verifikasi, batas UAT dan daftar file tercantum dalam [laporan rilis Admin](docs/qa/rilis-admin-2026-12-10.md).

## 9 Desember 2026 · Manajemen Grup

Portal Admin menyediakan manajemen anggota lintas grup untuk BPE dan Super Admin, serta pengaturan tipe, struktur grup dan pengurus oleh Super Admin. Perpindahan mempertahankan riwayat absensi; penugasan pengurus di tujuan diberikan secara eksplisit. [Panduan modul](docs/modules/group.md) · [Checkpoint dan pengujian](docs/CHECKPOINT_MANAJEMEN_GRUP.md).

## 8 Desember 2026 · Absensi anggota dan pengaturan modul

[Rincian dan verifikasi lokal](docs/CHECKPOINT_ABSENSI_ANGGOTA.md).

## 3 Desember 2026 · Layanan HR pada portal Member dan Staff

Home membuka satu kartu **Cuti, Sakit, dan Izin**. Halaman HR menyajikan saldo, riwayat pribadi, statistik hari kerja efektif, pemberitahuan dan antrean sesuai kewenangan. Atasan 1 memeriksa tugasnya di HP, HRD dapat memutus permohonan orang lain lintas unit dari HP. Karyawan dapat langsung menarik permohonan pribadi yang masih Menunggu. URL lama dan skema database tetap berlaku. [Panduan pegawai dan pemeriksa](docs/modules/cuti.md#layanan-hr-di-hp) · [Skenario penerimaan](docs/qa/portal-kalender.md#portal-hr-di-hp).

## 3 Desember 2026 · Rekap bulanan Ruang Admin HRD

Tabel dan unduhan Excel satu lembar menampilkan pegawai menurut departemen, termasuk yang tidak memiliki hari izin, sakit atau cuti. Setiap bulan memiliki tiga kolom dan setiap pegawai memiliki tiga total tahunan sesuai filter. Rincian harian dapat ditelusuri di halaman. Super Admin dapat mencatat atau mengoreksi tanggal akhir bekerja dari editor Data pegawai. Rekap memakai tanggal mulai dan akhir secara inklusif. Kolom basis data sudah tersedia pada rilis sebelumnya. [Panduan rekap dan pemeliharaan](docs/modules/cuti.md#rekap-bulanan-dan-ekspor-excel).

## 2 Desember 2026 · Master resmi dan status grup SK

Impor eksplisit memuat 31 tipe dan 114 grup dari katalog yayasan. Daftar ulang menggunakan daftar tipe berbeda untuk orang tua dan anak, memeriksanya saat simpan dan aktivasi, serta menempatkan grup berdasarkan urutan dalam tipenya. SK Guru-Online masuk ke tipe SK Guru. Keanggotaan profil memakai Aktif, Cuti, Lulus atau Nonaktif. [Panduan impor dan penempatan](docs/modules/group.md) · [Migrasi status](docs/database/migrations.md).

## 2 Desember 2026 · Aktivasi dari halaman Daftar Ulang

Keluarga memilih satu atau beberapa grup aktif pada biodata masing-masing orang tua dan anak. Dari halaman Daftar Ulang, BPE atau Super Admin memeriksa pilihan per orang dan mengaktifkan keluarga. Aktivasi menautkan setiap profil baru atau yang sudah cocok ke grup miliknya. Pilihan disimpan pada isian daftar ulang dan keanggotaan dicatat di tabel yang sudah ada. Data contoh grup tersedia melalui `npm run db:demo`. [Panduan aktivasi](docs/modules/aktivasi.md).

## 2 Desember 2026 · Perbaikan tombol keputusan pendaftaran SK

Form Terima/Tolak/Reset mengirim `registrationId` agar nilai status tombol tidak berbenturan dengan properti DOM `form.id`; action tetap menerima field lama `id`. Tes browser regresi dan panduan verifikasi diperbarui.

## 1 Desember 2026 · Penyelarasan dokumentasi portal dan kalender

SOP, spesifikasi, arsitektur, kamus data, runbook Docker, matriks UAT, formulir serah terima dan PDF yayasan diselaraskan dengan rilis portal. Dokumen Kalender serta modul terkait menjelaskan sumber agenda dan batas akses. Pemeriksaan perbedaan rilis menghubungkan berkas implementasi dengan panduan modul yang harus diperiksa. [Dokumen yayasan](docs/dokumentasi-yayasan/README.md) · [Cara memeriksa perubahan](docs/development/documentation-sync.md).

## 1 Desember 2026 · Portal, aktivasi orang tua, dan kalender

- Home Member dan Staff memakai menu kotak, tab Kalender dan Profil bermerek Eunike. Pintu Admin mempertahankan tampilan desktop, dengan ruang terpisah menurut tugas.
- Admin BPE mengelola SK semua cabang dan memakai absensi calon SK di HP. Admin HRD memakai ruang kerja HRD. Hak Super Admin tetap terpisah.
- Aktivasi orang tua baru memakai email individu dan sandi awal DDMMYYYY yang wajib diganti. Identitas Staff yang telah cocok dipertahankan pada akun yang sama.
- Kalender pribadi dan admin membaca jadwal dari modul pemiliknya dengan batas data sesuai pengguna. Template pengembangan mencakup integrasi modul terjadwal.

[Catatan rilis dan pembaruan Docker](docs/CHECKPOINT_PORTAL_KALENDER.md) · [Uji penerimaan](docs/qa/portal-kalender.md).


## 2026-12-01 • Snapshot pengembangan AI-ready

- Menyalin rilis terlampir ke superapp-ai-ready dan menyimpan bukti asal setiap berkas.
- Mengonsolidasikan pengutipan sel CSV pada dua ekspor SK dengan tes regresi khusus.
- Menambahkan inventaris rute, aksi, tabel dan komponen, dokumen produk dan operasi, panduan agen per lingkup dan skill kerja proyek.
- Menambahkan pemeriksaan kesegaran dokumentasi, kontrak API, skema, integritas snapshot dan scaffold modul.
- Menyimpan keputusan dan bukti uji di [laporan cleanup](docs/01-project-audit/cleanup-report.md) dan [validasi akhir](docs/01-project-audit/final-validation.md). Riwayat fitur sebelum kloning tersedia pada checkpoint Tahap 1–5.
