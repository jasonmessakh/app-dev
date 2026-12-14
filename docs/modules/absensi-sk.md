# Absensi sesi calon SK

Alur pencatatan bersama untuk HP dan desktop memiliki [hasil uji integrasi dan akses portal](../qa/portal-kalender.md). Pengguna memeriksa perangkat dan jaringan yayasan dalam UAT setempat.

Petugas menandai kehadiran pasangan pendaftar pada sesi SK. Satuan pencatatannya adalah pendaftaran dan sesi.

| Area | Implementasi dalam snapshot |
|---|---|
| Antarmuka dan kontrak | /admin/absensi membuat sesi. /admin/absensi/[id] menyajikan tabel pasangan dan kotak centang. buatSesi, simpanAbsen dan hapusSesi merupakan Server Actions. GET /admin/absensi/export mengunduh CSV. |
| Akses | BPE/admin membuat sesi, menyimpan absensi dan mengekspor. hapusSesi memeriksa peran admin. |
| Data | attendance_session, attendance_record, registration_sk dan auth_account (petugas pencatat). |

## Alur dan aturan bisnis

1. Isi judul dan waktu mulai. Sesi dapat memuat SK, lokasi dan catatan. Daftar pada layar memilih registrasi diajukan atau diterima dan menerapkan filter SK jika diisi.
2. Menyimpan formulir menulis hadir atau tidak untuk seluruh ID registrasi yang dikirim. Tindakan bersama di HP dan desktop memvalidasi peserta yang masih layak, lalu menyimpan keadaan awal atau perubahan yang dikirim. Kunci session_id/registration_sk_id menjaga satu rekaman pasangan per sesi.
3. CSV melaporkan sesi tanpa record sebagai Belum diabsen. Sesi yang mempunyai record memuat kehadiran per pasangan.

## Skenario penerimaan

- Buat sesi dengan dan tanpa filter SK. Ubah satu centang, simpan ulang, lalu bandingkan jumlah baris dan isi CSV.
- Periksa pembatasan hapus sesi dengan akun BPE biasa dan admin di database uji.

## Batas dan keputusan terbuka

- Kehadiran pegawai, shift dan penggajian tidak ditemukan pada alur ini. saveAttendance memeriksa kelayakan registrasi dan sesi di server. Penulisan daftar peserta berada dalam satu transaksi.

## Sumber implementasi

- `src/app/admin/absensi/[id]/page.tsx`
- `src/app/admin/absensi/actions.ts`
- `src/app/admin/absensi/export/route.ts`
- `src/db/schema-admin.ts`
- `src/lib/attendance.ts`
- `tests/sk/attendance.integration.ts`

## Bukti pada clone

**IMPLEMENTED_VERIFIED untuk skenario berikut.** Halaman admin berhasil dibuka dan ekspor absensi dengan data sintetis identik dengan baseline pada seluruh byte. Uji ini tidak meliputi seluruh tindakan pencatatan kehadiran melalui UI. [Bukti eksekusi](../qa/clone-runtime.md).

## Kalender dan pintu seluler

Admin BPE untuk seluruh cabang dapat mencatat kehadiran di HP melalui **Beranda → Member → Absensi calon SK** (`/staf/absensi`). Pada desktop gunakan `/admin/absensi` untuk mengelola sesi. Jadwal kalender mewakili sesi pertemuan calon SK. Banyaknya pasangan yang hadir tidak menghasilkan banyak agenda. [Aturan kalender](../calendar.md).

## Pengurutan pada halaman Admin

Pada daftar sesi Admin, pilih judul kolom untuk mengurutkan waktu, judul, SK, tempat atau jumlah hadir. Pada halaman sesi, kolom Pasangan dan SK mengurutkan daftar. Kotak centang dan tombol simpan tetap digunakan untuk pencatatan.

## Latihan dengan data 2027

Daftar calon SK memuat sepuluh sesi mingguan. Tujuh sesi mempunyai catatan untuk ketujuh pasangan yang memenuhi syarat. Pada sesi kedelapan, tiga pasangan sudah tercatat. Dua sesi lainnya dapat dipakai untuk memasukkan kehadiran pertama. [Skenario pendaftaran](pendaftaran-sk.md#latihan-operator-dengan-data-2027).

## Tampilan Admin, Desember 2026

Pada **Absensi Calon SK**, formulir sesi menampilkan label Judul pertemuan, Tanggal dan waktu mulai, Tempat, SK, dan Catatan. Dari daftar, pilih **Isi absen** pada sesi yang diinginkan. Saat menelusuri checklist dengan Tab, nama checkbox mengidentifikasi pasangan. Laporan semester untuk anggota aktif berada di [modul Absensi Anggota SK](absensi-anggota.md).
