# Identitas, akun, portal dan peran

Tiga pintu masuk dan penggabungan peran memiliki [hasil uji portal](../qa/portal-kalender.md). Uji perangkat dan akses jaringan instalasi yayasan tetap dilakukan setempat.

Akun login menghubungkan akses publik, staf SK dan layanan HR melalui profil dan peran.

| Area | Implementasi dalam snapshot |
|---|---|
| Antarmuka | /masuk/member, /masuk/staff, /masuk/admin, /portal, /profil, /password, /admin/home dan /admin/akun. /login tetap tersedia untuk tautan lama. |
| Data | auth_account, auth_session, login_limit, user, profile, profile_role, role dan hr_account_directory untuk penautan HR. |
| Kontrak | login/logout dan passwordAction melayani akun. buatAkun/ubahAkun memerlukan admin. savePortalRoles dan linkAccountProfile mengelola relasi dalam transaksi. Semua berbasis server; tidak ada kontrak API login publik khusus yang didokumentasikan. |

## Alur dan aturan bisnis

1. Login menormalisasi email, memeriksa batas percobaan, akun aktif dan sandi. Token acak kembali sebagai cookie HttpOnly, dengan hash pada sesi server dan masa berlaku 30 hari.
2. Jika sandi awal harus diganti, buka /password. Perubahan memerlukan sandi lama dan sandi baru 12–256 karakter. Setelah berhasil, seluruh sesi akun dicabut.
3. Peran portal efektif menggabungkan daftar lama di akun dan pemetaan profile_role. Pintu mobile membawa pengguna ke Home bersama, sedangkan pintu Admin memeriksa kewenangan desktop. sessionHome menentukan pilihan bawaan pada alur lama. Peran portal karyawan dipetakan ke admin_bpe, sedangkan kode profil karyawan merujuk ke HR.
4. Superadmin membuat akun pusat dan mengubah peran. Pemutakhiran mengunci perubahan peran dan melindungi satu superadmin terakhir. Data pegawai ditangani oleh editor HR terkait.

Beranda menampilkan bagian **Staf** hanya untuk profil dengan kode peran `karyawan`. Di dalam bagian ini, kartu **Cuti** memerlukan pegawai dan tugas aktif di direktori HR. Angka pada kartu merupakan jumlah keputusan yang masih menjadi kewenangan pemeriksa. Akun dengan tugas Member dan Staf melihat kedua bagian. BPE mendapat pintasan **Absensi calon SK** di bagian **Member**, termasuk ketika akun BPE hanya memegang tugas SK. Tujuan seluruh pintasan dan modul yang masih disiapkan tercantum pada [daftar menu Beranda](../qa/portal-profil-direktori.md). Buka [panduan layanan di HP](cuti.md#layanan-hr-di-hp) untuk batas data pribadi dan antrean.

## Skenario penerimaan

- Gunakan tests/portal/session-home.test.ts untuk kombinasi peran. Lanjutkan dengan UAT login, perubahan sandi, logout, akses lintas modul dan dua sesi pada satu akun.
- Pastikan penggantian peran portal tidak menghapus penugasan HR dari profil yang sama.

## Batas dan keputusan terbuka

- Profil menampilkan nama, email, penugasan dan akses ke penggantian sandi. Lihat [perilaku aktivasi orang tua](aktivasi.md) dan [panduan portal](../CHECKPOINT_PORTAL_KALENDER.md).

## Sumber implementasi

- `src/lib/auth.ts`
- `src/lib/portal-roles.ts`
- `src/app/(staff)/login/actions.ts`
- `src/hr/actions/auth.ts`
- `src/db/portal-account.ts`
- `src/app/admin/akun/actions.ts`
- `src/app/portal/page.tsx`

## Bukti pada snapshot sebelum perubahan portal

**IMPLEMENTED_VERIFIED untuk skenario berikut.** Login, rotasi sandi, login ulang, beranda admin/anggota, pembatasan ekspor dan logout diperiksa pada akun sintetis. Kombinasi penugasan dan perilaku cookie pada origin target perlu ditinjau bersama laporan runtime. [Bukti eksekusi](../qa/clone-runtime.md).

Akun dengan profil pengurus aktif dapat membuka layanan Absensi Anggota SK di portal. Akses peserta memakai keanggotaan per profil, termasuk profil anak yang belum memiliki akun.

## Menyaring akun menurut peran

Di `/admin/akun`, Super Admin memilih satu peran aplikasi. Tampilan awal memuat seluruh akun. Filter membaca gabungan `auth_account.roles` dan kode `profile_role` yang dipetakan oleh `effectivePortalRoles`. Daftar menampilkan satu baris per akun. Akun Anggota yang juga Pewawancara SK dapat ditemukan melalui kedua pilihan, dan kedua penugasannya tetap terlihat. Memilih filter tidak mengubah peran. Saat membuat atau menyunting akun dari hasil filter, halaman kembali ke filter semula. Akun yang tak lagi memiliki peran terpilih keluar dari hasil. Perilaku filter diatur oleh `src/app/admin/akun/role-filter.ts`.

| Pilihan | Nilai `role` pada URL | Kode profil yang setara |
|---|---|---|
| Super Admin | `admin` | `superadmin` |
| Admin BPE | `karyawan` | `admin_bpe` |
| Pewawancara SK | `interviewer` | `pewawancara` |
| Anggota | `anggota` | `anggota` |

Kode profil `karyawan` berarti pegawai HR. Akun dengan kode itu saja tidak masuk hasil Admin BPE. Gunakan Data pegawai untuk mengelola penugasan HR sesuai izin editor. Uji akun dengan peran lama saja, peran profil saja, peran rangkap, tanpa peran, dan filter tanpa hasil. Uji pula penolakan tindakan dari pengguna tanpa hak serta perlindungan Super Admin sendiri/terakhir.


## Urutan daftar akun Admin

Pada **Akun & Peran**, klik kolom Akun, Email, Peran aplikasi atau Kepegawaian untuk mengurutkan data yang tampak. Kolom Kepegawaian tersedia bagi pengelola yang memiliki kewenangan HR terkait. Klik judul yang sama untuk membalik urutan. Filter peran dan urutan tetap terpilih setelah pengguna menyimpan akses atau membuat akun. Verifikasi kedua arah, filter dan penyimpanan akses bersama melalui `npm run test:admin:ui`.

Di halaman pemilih modul Admin, Super Admin membuka **Direktori Keluarga** melalui kartu modulnya. Menu **Pengaturan aplikasi** memuat **Akun & Peran** dan **Pengaturan**.

## Tampilan Admin, Desember 2026

Di Akun & Peran, terapkan filter untuk membatasi daftar. **Reset filter** mengembalikan cakupan daftar. **Data pegawai** membuka editor akun pada baris itu, sementara **Kelola akses** membuka panel izin akun. Nama aksesibel menyertakan identitas baris. Periksa fokus keyboard pada ketiga kontrol dengan filter aktif.

## Navigasi portal dan pengumuman pribadi

Akun Member dan Staff memakai lima pintu bawah secara berurutan, **Home**, **Kalender**, **Scan QR**, **Pengumuman** dan **Profil**. Pemindai menggunakan profil akun aktif dan kebijakan pertemuan. Di Pengumuman, server mengambil notifikasi yang tertuju ke identitas pengguna pada profil yang sedang masuk. Pesan HR memerlukan akses HR yang berlaku. Daftar menampilkan 20 pesan per halaman dengan waktu WIB. Tautan rincian mengikuti tujuan portal yang diizinkan. Pengumuman menggunakan pesan yang sudah diterbitkan modul sumber. [Panduan pindai](pertemuan-qr.md).

Untuk menghindari salah penerima, daftar pengumuman memerlukan hubungan akun–profil yang jelas. Jika satu identitas pengguna penerima terhubung ke dua profil, pesan tidak ditampilkan sampai hubungan diperiksa. Modul yang membuat pemberitahuan tetap menjadi penerbit pesan.

## Identitas keluarga dan Pendaftaran Anak

Portal menampilkan menu untuk Member dewasa dengan relasi Ayah atau Ibu yang sah dan tidak ambigu. Rute dan aksi server memeriksa kembali hubungan ini. Akun tambahan atau grup pribadi baru tidak dibuat saat keluarga lama mengaktifkan anak. Untuk aktivasi keluarga baru, setiap akun Member baru wajib mengganti sandi awal tanggal lahirnya dalam format MM-DD-YYYY. Akun Staff yang cocok tetap memakai sandi lama. Lihat [batas akses dan uji](../qa/tahap-0.md).
