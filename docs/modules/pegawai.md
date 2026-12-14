# Direktori pegawai dan garis pelaporan

**IMPLEMENTED_UNVERIFIED** · CONFIRMED untuk keberadaan dan perilaku yang terlihat dalam kode. Pengujian di bawah adalah skenario penerimaan kecuali hasil eksekusi dinyatakan pada laporan verifikasi klon.

Superadmin melengkapi akun yang sudah terdaftar dengan data pegawai, unit kerja dan peran operasional HR.

| Area | Implementasi dalam snapshot |
|---|---|
| Antarmuka | Tautan Data pegawai pada /admin/akun menuju /admin/akun/[id]/pegawai. Parameter URL adalah ID akun. Halaman mencari profil melalui hr_account_directory dan menyajikan EmployeeEditor. |
| Izin dan kontrak | pageUser("SUPERADMIN") dan accountAction memeriksa akses. accountAction meneruskan profil yang dipilih ke saveAccount dengan preserveSuperadmin=true. |
| Data | auth_account, auth_session, profile, user, profile_role, hr_employee, hr_assignment, hr_department, hr_reporting_line, audit_log dan view hr_account_directory. |

## Alur dan aturan bisnis

1. Pilih akun pusat. KARYAWAN membutuhkan departemen. Super Admin dapat memberikan penugasan karyawan, atasan atau **Admin HRD**. Pilihan Admin HRD menyimpan kode HRD yang sama dengan penugasan lama. Pemegangnya masuk ke pintu Admin untuk membuka antrean dan laporan di /admin/hrd. Akses layanan pribadi dari HP mengikuti penugasan pegawai pada akun yang sama.
2. Layanan memakai kembali profil; penulisan pegawai berdasarkan profil menghasilkan ID hr_employee. Atasan yang dipilih harus aktif, memiliki peran ATASAN_1 dan tidak membentuk siklus pelaporan.
3. Penempatan awal memakai tanggal mulai. Pada pegawai yang sudah ada, penempatan efektif memakai tanggal kini. Data akun dan penugasan diperbarui dalam satu transaksi. Kuota cuti memerlukan penerapan kebijakan.

## Mencatat dan mengoreksi akhir masa kerja

Super Admin membuka **Akun → Data pegawai**, mengisi **Tanggal akhir bekerja (opsional)** pada akun yang sesuai lalu menyimpan. Tanggal ini adalah hari kerja terakhir, sehingga tanggal mulai dan tanggal akhir sama-sama termasuk dalam masa kerja. Nilai kosong membuka kembali akhir periode. Simpan tanggal akhir yang sama atau lebih baru daripada tanggal mulai. Kotak **Akun login aktif untuk semua modul** mengatur akses secara terpisah.

Misalnya pegawai berhenti pada 31 Desember 2026. Pegawai masih termasuk dalam rekap 2026 dan tidak muncul pada rekap 2027. Jika pegawai bekerja satu hari pada 1 Januari 2027, tahun 2027 juga termasuk. Saat mengoreksi tanggal akhir, buka kembali kedua tahun terkait agar nama, angka dan hasil Excel dapat diperiksa. Hari pengajuan yang jatuh di luar masa kerja hasil koreksi tidak dihitung dalam rekap.

Formulir mengirim tanggal akhir melalui `accountAction`, lalu `saveAccount` menyimpan `hr_employee.ends_on`. Pengiriman melalui formulir versi lama yang tidak menyertakan kolom ini mempertahankan tanggal yang sudah disimpan. [Panduan rekap bulanan](cuti.md#rekap-bulanan-dan-ekspor-excel).

## Skenario penerimaan

- Uji kasus editor pegawai pada tests/hr/database.integration.ts. Verifikasi bahwa pemberian tugas HR pada akun lama mempertahankan akses non-HR dan status superadmin.
- Buka editor untuk akun lama berkode HRD. Pastikan **Admin HRD** sudah tercentang, lalu verifikasi akses laporan desktop dan hak pribadi sesuai penugasan.
- Pilih dua pegawai untuk memeriksa penolakan relasi melingkar. Verifikasi perubahan unit efektif di perhitungan cuti.

## Batas dan keputusan terbuka

- Ini adalah editor penugasan pegawai pada akun. Modul penggajian, impor histori massal dan siklus evaluasi belum tersedia melalui editor ini.

## Sumber implementasi

- `src/app/admin/akun/[id]/pegawai/page.tsx`
- `src/hr/components/employee-editor.tsx`
- `src/hr/actions/admin.ts`
- `src/hr/admin-service.ts`
- `src/db/account-identity.ts`
- `drizzle/hr-directory.sql`

## Bukti pada clone

**IMPLEMENTED_VERIFIED untuk skenario berikut.** Uji direktori demo dan editor pegawai pada PostgreSQL lulus. Pemeriksaan mencakup pemakaian kembali profil dan preservasi peran non-HR. [Bukti eksekusi](../qa/clone-runtime.md).

## Tampilan Admin, Desember 2026

Pilih **Data pegawai** pada akun untuk menyunting data yang tersedia sesuai peran. **Kembali ke daftar akun** mengarahkan operator ke daftar. Gunakan aksi simpan bila ada perubahan yang ingin dipertahankan sebelum kembali.
