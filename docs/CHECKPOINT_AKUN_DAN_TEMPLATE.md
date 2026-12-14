# Tahap 2 | Akun SuperApp dan template staf
30 November 2026

## Cara pakai

Superadmin membuka **Pengaturan aplikasi → Akun & Peran**. Cari email orang tersebut di daftar. Jika sudah tersedia, gunakan baris yang sama untuk semua penugasan. Jika orang tersebut baru, gunakan **Buat akun** satu kali. Untuk pegawai HR saja, kotak peran SK dapat dikosongkan saat membuat akun. Lanjutkan ke **Data pegawai** untuk memberikan akses cuti.

| Tugas | Tempat | Data yang diatur |
|---|---|---|
| Menambah akun atau mengganti kata sandi | /admin/akun | Satu identitas login. Email yang sudah digunakan menampilkan pemberitahuan untuk memakai akun yang ada. |
| Memberi kewenangan umum atau SK | Akses aplikasi pada baris akun | Superadmin, petugas BPE (SK), pewawancara SK, anggota. Petugas BPE menyimpan kode lama karyawan pada auth_account.roles dan pemetaan admin_bpe pada profile_role. |
| Memberi penugasan kepegawaian | Data pegawai pada baris yang sama | Kode pegawai, tanggal mulai, departemen, atasan, serta peran karyawan HR, Atasan 1, Atasan 2 dan HRD. Atasan 2 dapat dicatat, belum menjadi tahap persetujuan. Status aktif dan email login berlaku untuk seluruh aplikasi. |
| Mengatur aturan cuti | Pengaturan cuti | Kebijakan, kalender, cuti wajib, jenis permohonan, dan audit. Tautan lama /hr/admin/accounts mengarah ke /admin/akun. |

Contoh: seseorang dapat menjadi pewawancara SK sekaligus karyawan HR. Centang Pewawancara SK di direktori, lalu buka Data pegawai orang tersebut dan berikan peran Karyawan. Ia menggunakan satu email dan kata sandi, dengan menu wawancara serta cuti sesuai penugasan. Pemberian salah satu peran tersebut tidak memberikan wewenang mengelola akun.

## Implementasi dan kompatibilitas

- src/components/staff-shell.tsx mengambil kerangka admin SK sebagai template bersama. Sesi staf, wawancara, admin SK, portal HR dan pengaturan HR menggunakan sidebar desktop, header, tombol keluar, dan menu seluler yang sama. Kartu, tombol dan kolom input HR memakai komponen atau gaya admin. Login, penggantian kata sandi awal, dan jalur publik keluarga memiliki alur tersendiri. Menu publik keluarga tetap berisi dua tab.
- src/app/admin/akun/page.tsx dan actions.ts merupakan pintu pengelolaan identitas. Daftar peran dibaca melalui relasi eksplisit akun ke profil dan dikelompokkan per akun. Label Petugas BPE (SK) membedakan peran portal lama dari peran karyawan HR. Pengaturan kata sandi berada di direktori ini.
- src/app/admin/akun/[id]/pegawai/page.tsx memakai ID akun pada URL dan mengambil ID profil dari hr_account_directory. Komponen employee-editor.tsx mengirim ID profil saat menyimpan penugasan HR melalui accountAction. Penugasan memerlukan superadmin dan akun yang sudah ada.
- src/hr/admin-service.ts mempertahankan status superadmin dari database di dalam transaksi untuk jalur edit pegawai. Peran superadmin diatur dari direktori. Penugasan HR dapat dicabut tanpa menghapus peran SK. Proteksi akun sendiri dan superadmin aktif terakhir tetap diperiksa.
- Guard di layout, halaman serta aksi tetap berlaku. Tautan pada sidebar disusun menurut peran. Untuk modul berikutnya, pasang StaffShell di batas layout internal yang belum memiliki kerangka tersebut, gunakan komponen UI admin, lalu tambahkan guard khusus modul. Hindari membungkus satu halaman dengan dua shell.
- Tidak ada migrasi tabel atau penyalinan akun. Akun dan data lama tetap memakai auth_account, profile, profile_role, hr_employee, hr_assignment dan hr_reporting_line. Tindakan rilis ini tidak mengoreksi data peran lama secara massal.

## Uji penerimaan yang dapat diulang

1. Login dengan superadmin. Buka tautan lama /hr/admin/accounts. Pastikan halaman tujuan Akun & Peran dan ada satu tempat membuat akun.
2. Buat akun sintetis sebagai pewawancara. Pada baris itu buka Data pegawai, isi kode, tanggal mulai, departemen dan peran Karyawan. Simpan dan periksa masih ada satu akun, satu profil, peran pewawancara dan karyawan HR.
3. Dari direktori, tambahkan Anggota pada akun tersebut. Pastikan Karyawan HR tetap ada dan Superadmin tetap kosong. Masuk sebagai pengguna itu dan periksa akses ke wawancara, portal cuti dan riwayat pengajuan. Ia tidak berwenang membuka direktori akun.
4. Buka admin SK, pengaturan cuti, wawancara dan portal pegawai di desktop serta ponsel. Periksa sidebar atau tombol Menu, area isi, tombol keluar, dan tujuan masing-masing tautan.
5. Pada database khusus tes, ikuti urutan perintah di CHECKPOINT_SK.md. Uji database HR mencakup mempertahankan superadmin ketika peran HR berubah, pencabutan peran HR dan penolakan percobaan menonaktifkan superadmin sendiri.
6. Dokumen Word, Excel dan PDF di dokumentasi-yayasan merupakan dokumen awal. Untuk lokasi layar Akun & Peran setelah pembaruan ini, gunakan panduan Tahap 2 ini.

## Lanjutan

Untuk UAT yayasan, gunakan akun BPE, pegawai HR biasa, dan seorang pengguna dengan dua peran. Periksa penugasan pada data yang sudah ada. Group dan Konseling masih membuka halaman pengembangan. Keputusan untuk membangun isi kedua modul tersebut tetap berada pada pemilik produk.

## Hasil verifikasi lokal Tahap 2

Build produksi Next.js dan pemeriksaan TypeScript lulus. Pada PostgreSQL 17 dengan data sintetis, delapan uji unit HR, enam belas subuji integrasi HR beserta uji induknya, dan uji integrasi aktivasi SK lulus.

Pada Chromium 390 × 844 dan 1440 × 844, halaman SK, direktori akun, data pegawai, portal staf, halaman wawancara, pengaturan cuti, portal karyawan, pengajuan, riwayat, persetujuan Atasan 1 dan ruang HRD menggunakan template staf bersama. Lebar dokumen sesuai viewport pada halaman yang diperiksa. Pada ponsel, Menu dapat membuka direktori dari halaman kebijakan cuti.

Uji lintas modul membuat satu akun pewawancara, menambahkan peran karyawan dari Data pegawai, lalu menambahkan peran anggota dari direktori. Pemeriksaan database menemukan ketiga peran pada satu profil. Superadmin tidak ikut diberikan. Pengguna tersebut dapat login, membuka wawancara dan cuti, serta tidak dapat membuka direktori admin. Tautan /hr/admin/accounts mengarah ke direktori bersama. Halaman publik Visi Misi menampilkan dua tab keluarga. Verifikasi dilakukan di lingkungan lokal dengan data sintetis.
