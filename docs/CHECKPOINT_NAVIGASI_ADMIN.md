# Tahap 5 · Navigasi admin per modul

30 November 2026. Dasar pekerjaan adalah 198 berkas dalam ZIP lengkap Tahap 4. Seluruh berkas dicocokkan dengan source kerja sebelum perubahan.

## Kebutuhan dan keputusan

Ketika admin memilih kartu modul, sidebar desktop dan tombol Menu di ponsel harus menampilkan layanan yang berkaitan dengan modul itu. Sebelumnya StaffShell menyusun satu daftar dari seluruh peran akun, sehingga pengaturan cuti juga dapat muncul ketika superadmin bekerja pada pendaftaran SK.

Pemilihan konteks berlaku untuk pemegang akses panel admin, yaitu superadmin dan petugas BPE. Pengguna dapat merangkap peran HR atau pewawancara. Server menentukan tautan yang tersedia berdasarkan sesi dan penugasan. Navigasi lalu memilih kelompok tautan berdasarkan alamat halaman. Halaman detail memakai kelompok induk dan menandai tautan yang paling spesifik. Setiap tab browser mengikuti alamatnya sendiri.

| Halaman atau pilihan | Menu yang tampil untuk pemegang akses panel admin |
|---|---|
| Pilih modul di `/admin/home` | Kartu modul. Superadmin juga dapat membuka Akun & Peran. Kartu HR mengarah ke kebijakan untuk superadmin dengan hak konfigurasi atau ke portal cuti untuk BPE dengan penugasan dan data pegawai HR. |
| Pendaftaran SK dan turunannya | Dashboard, Visi Misi, pendaftaran, absensi, daftar ulang, persembahan dan pengaturan formulir. Jadwal wawancara tampil untuk superadmin atau pewawancara. Rute `/wawancara` juga berada dalam konteks SK. |
| Cuti, Izin & Sakit di `/hr` dan `/hr/admin/*` | Layanan pegawai memerlukan data pegawai. Pengajuan, persetujuan tim dan ruang HRD mengikuti peran. Pengaturan kebijakan, kalender, cuti wajib, jenis dan audit mengikuti peran superadmin pada profil. |
| Akun & Peran dan Data pegawai | Pengaturan aplikasi. Tautan lama `/hr/admin/accounts` mengarah ke direktori akun dan navigasi ikut berpindah. |
| Group dan Konseling | Status modul terpilih. Kedua kartu masih menuju halaman pengembangan. |
| Akun saya atau ganti sandi biasa | Pintu kembali ke pemilih modul. Pada ganti sandi wajib, menu layanan disembunyikan. |

**Ganti modul** membawa pengguna kembali ke kartu di `/admin/home`. **Portal Staf** di header tetap menuju `/staf`. Pada ponsel, buka **Menu** untuk menemukan **Ganti modul**. Anggota dan keluarga tetap mengikuti template Eunike. Staf tanpa akses panel admin tetap memakai menu berdasarkan penugasannya.

## Implementasi

| Berkas | Perubahan |
|---|---|
| `src/components/staff-shell.tsx` | Server menyiapkan kelompok tautan SK, HR dan pengaturan aplikasi sesuai hak akun. Kedua ukuran layar memakai komponen menu yang sama. |
| `src/components/staff-navigation.tsx` | Komponen baru yang membaca pathname dan parameter fitur pada halaman pengembangan, memilih kelompok menu, serta menandai halaman atau bagian aktif. |
| `src/components/admin-mobile-menu.tsx` | Menu ponsel menutup saat URL berganti, termasuk saat hanya parameter halaman yang berubah. |
| `src/app/admin/home/page.tsx` | Menampilkan kartu Akun & Peran bagi superadmin dan pintu HR yang sesuai untuk akun rangkap. Group dan Konseling diberi keterangan status. |
| `src/hr/auth.ts` | Fungsi pembaca identitas HR dari sesi digunakan kembali oleh menu dan pemilih modul untuk memeriksa data pegawai. |
| `src/app/admin/akun/page.tsx`, `src/app/admin/akun/[id]/pegawai/page.tsx` | Breadcrumb kembali ke pemilih modul admin. |
| `README.md`, `AGENTS.md`, checkpoint ini | Petunjuk penggunaan dan titik mulai untuk sesi berikutnya. |

Tidak ada perubahan skema, migrasi, data demo, aksi mutasi, atau alur persetujuan. Izin membuka halaman dan menjalankan aksi tetap berasal dari pemeriksaan server. Status implementasi modul pada PETA_MODUL_EUNIKE.md tetap berlaku.

## Verifikasi aktual sesi Tahap 5

- Build produksi Next.js 15.5.29 dan pemeriksaan TypeScript lulus.
- Pada PostgreSQL 17.9 lokal dengan data sintetis, migrasi dan seed berhasil. Uji portal (13), domain HR (8), integrasi HR (16 subuji dan 1 induk), integrasi aktivasi SK (1), serta integrasi fixture demo (2) lulus.
- Pada Chromium 390 × 844 dan 1440 × 844, superadmin masuk melalui pemilih modul, berpindah SK → detail pendaftaran → wawancara → Ganti modul → HR → kalender. Navigasi mengikuti tombol kembali browser, muat ulang, dan tautan langsung. Dua tab yang menampilkan Form Builder dan kebijakan HR mempertahankan konteks masing-masing. Menu ponsel menutup setelah tautan dipilih. Pada halaman yang diperiksa, lebar dokumen sesuai viewport.
- Direktori dapat dibuka melalui rute HR lama. Data pegawai mempertahankan penanda Akun & Peran. Kartu Group dan Konseling menampilkan nama dan status masing-masing. Akun saya tidak membawa daftar tautan operasional modul sebelumnya.
- BPE biasa hanya melihat layanan SK yang sesuai. BPE merangkap pegawai HR (Tia) memperoleh kartu cuti dan menu Ajukan permohonan. Kedua akun gagal membuka direktori superadmin dan pengaturan kebijakan lewat URL langsung. Regresi portal staf multi-peran, halaman anggota, serta penggantian sandi wajib lulus. Superadmin tanpa data pegawai melihat pengaturan cuti di dalam HR dan dapat membuka direktori akun untuk melengkapi data pegawai.

## Mengulang pengujian dan melanjutkan

1. Gunakan source lengkap dari ZIP Tahap 5. Untuk verifikasi otomatis ikuti perintah pada README dan checkpoint Tahap 4. Jalankan integrasi HR pada database tes baru sebelum membuat akun atau memasang fixture.
2. Pada database demo, gunakan Tia untuk memeriksa perpindahan SK dan HR. Untuk bagian konfigurasi cuti serta Akun & Peran, gunakan akun superadmin uji yang sudah disiapkan untuk UAT. Akun dalam demo Tahap 4 tetap berjumlah sepuluh dan tidak mencakup superadmin.
3. Saat menambahkan modul internal yang sudah disetujui yayasan, buat kartu pada pemilih modul dan kelompok tautan di StaffShell, daftarkan alamatnya di komponen navigasi, lalu periksa halaman dan aksi server. Uji satu tautan langsung, satu halaman detail dan perpindahan konteks pada ponsel.
4. UAT yayasan serta deployment VPS masih terbuka. Tahap ini tidak menjalankan deployment atau memulai implementasi Group.
