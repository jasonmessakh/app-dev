# Kebijakan, kalender dan cuti wajib

**IMPLEMENTED_UNVERIFIED** · CONFIRMED untuk keberadaan dan perilaku yang terlihat dalam kode. Pengujian di bawah adalah skenario penerimaan kecuali hasil eksekusi dinyatakan pada laporan verifikasi klon.

Superadmin menyiapkan jenis pengajuan, tahun kalender, hak tahunan dan batch cuti wajib yang dipakai perhitungan HR.

| Area | Implementasi dalam snapshot |
|---|---|
| Antarmuka | /hr/admin/[section] mendukung policy, calendar, mandatory, types dan audit. Bagian accounts mengalihkan ke /admin/akun. |
| Akses dan kontrak | pageUser serta policyAction, calendarAction, mandatoryAction dan typeAction mensyaratkan SUPERADMIN. Ringkasan audit membaca hingga 100 perubahan pengaturan HR yang tercantum dalam filter. |
| Data | hr_policy, hr_calendar_year, hr_calendar_day, hr_leave_type, hr_mandatory_batch, hr_entitlement, hr_leave_ledger, hr_allocation, hr_request, hr_request_day, hr_employee, hr_assignment, notification dan audit_log. |

## Alur dan aturan bisnis

1. Tentukan kuota bebas/wajib per departemen dan tahun serta tanggal kedaluwarsa. Pratinjau memperlihatkan pegawai terdampak. Terapkan kebijakan untuk menerbitkan atau menyesuaikan hak.
2. Perubahan tanggal libur membatalkan verifikasi kalender tahun terkait. Verifikasi ulang mengubah versinya. Jenis pengajuan menentukan perhitungan hari kerja/kalender, pemotongan, batas, bukti dan durasi yang tersedia bagi pegawai.
3. Pratinjau dan terbitkan cuti wajib per unit, tahun, dan kumpulan tanggal. Kunci operasi menghindari publikasi ulang batch yang sama. Pengerjaan saldo kedaluwarsa memiliki entri CLI db:expire.

Pemeliharaan masa kerja dilakukan oleh Super Admin di **Akun → Data pegawai**. Tanggal akhir dapat diisi, dikoreksi atau dikosongkan. Ruang Admin HRD memakai masa kerja itu untuk menentukan tahun laporan pegawai. [Panduan pencatatan](pegawai.md#mencatat-dan-mengoreksi-akhir-masa-kerja).

## Pilihan durasi di Jenis Pengajuan

Di setiap kartu **Jenis pengajuan**, periksa status aktif, dasar hitung, maksimal hari per permohonan, ambang bukti (0 berarti opsional), dan batas mundur. Di bawah isian tersebut, pilih aturan potongan dan lihat tabel **Durasi yang diizinkan**. Kolom **Potongan saldo** dan **Nilai di rekap** memperlihatkan dampak pilihan per satu hari kerja yang disetujui. Klik **Simpan aturan** untuk jenis yang sedang diedit.

Pada tiap jenis, Super Admin memilih setengah hari pagi/siang, 2 jam, 4 jam dan sehari penuh. Sehari penuh aktif secara bawaan dan dapat dinonaktifkan. Untuk jenis yang aktif, sediakan setidaknya satu pilihan. Opsi potongan saldo jenis berlaku untuk sehari penuh dan setengah hari. Durasi 2 atau 4 jam mempunyai potongan tetap 0 bahkan jika jenis itu memakai saldo bebas untuk durasi lainnya.

Contoh: aktifkan 2 jam dan 4 jam, lalu matikan sehari penuh dan setengah hari pada suatu jenis Izin. Pegawai hanya dapat memilih durasi 2 atau 4 jam dengan satu tanggal. Saat izin pada hari kerja disetujui, laporan HRD dan Excel menambah 1. Detail menampilkan jumlah jam sebenarnya. Lihat [aturan durasi dan tanggal](cuti.md#durasi-dan-tanggal-pengajuan).

## Skenario penerimaan

- Gunakan tests/hr/database.integration.ts untuk dry-run kebijakan, batch idempoten, saldo masa berlaku dan kalender yang berubah.
- Bandingkan jumlah penerima di pratinjau dengan hasil commit pada dataset sintetis stabil. Periksa audit dan saldo bebas sebelum/sesudah batch wajib.

## Batas dan keputusan terbuka

- Kuota diterbitkan penuh; prorata individu, revisi batch yang telah terbit dan koreksi historis di luar koreksi izin per jam memerlukan alur baru. Jangan menjanjikan bahwa CLI kedaluwarsa dijadwalkan pada instalasi tertentu tanpa memeriksa konfigurasinya.

## Sumber implementasi

- `src/app/hr/admin/[section]/page.tsx`
- `src/hr/actions/admin.ts`
- `src/hr/admin-service.ts`
- `src/hr/expire.ts`
- `src/hr/components/admin-config.tsx`

## Bukti pada clone

**IMPLEMENTED_VERIFIED untuk skenario berikut.** Suite integrasi PostgreSQL lulus untuk kalender, kebijakan, cuti wajib dan penanganan kedaluwarsa. Halaman kebijakan juga memberi HTTP 200 pada sesi admin. [Bukti eksekusi](../qa/clone-runtime.md).

## Urutan daftar pengaturan

Buka **Urutkan** di atas daftar kebijakan, jenis pengajuan, tahun kalender, hari libur atau audit. Pilih data yang ditampilkan dalam daftar tersebut. Klik pilihan yang sama untuk membalik arah. Urutan tahun dan hari libur dapat diatur terpisah. Audit mula-mula menampilkan 100 perubahan terkini. Saat memilih kolom lain, sistem mengurutkan seluruh perubahan HR yang masuk dalam cakupan audit sebelum mengambil 100 baris.

## Tampilan Admin, Desember 2026

Pengaturan menampilkan pesan yang sesuai bila daftar tahun kalender, hari libur, jenis pengajuan atau riwayat audit kosong. Daftar kosong tersebut tidak menampilkan menu urut. Periksa tampilan kosong dan tampilan berisi data secara terpisah. Untuk aturan durasi dan dampak saldo, gunakan [contoh Jenis Pengajuan pada pedoman Admin](../ui-ux/Pedoman_UI_UX_Admin.md#jenis-pengajuan).

## Penerbitan kuota bebas setelah koreksi izin

Kekurangan saldo yang timbul dari koreksi izin dibawa ke pemberian jatah cuti bebas. Contohnya, saldo −0,5 hari yang menerima kuota baru 12 hari membuat saldo tersedia menjadi 11,5 hari. Penerbitan ulang dengan kuota yang sama harus mempertahankan hasil pelunasan sebelumnya. Uji kuota wajib secara terpisah. Prasyarat jenis tujuan, laporan dan verifikasi ada dalam [panduan koreksi](../qa/koreksi-izin-atasan.md).
