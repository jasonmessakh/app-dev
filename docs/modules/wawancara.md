# Penjadwalan dan hasil wawancara SK

**IMPLEMENTED_UNVERIFIED** · CONFIRMED untuk keberadaan dan perilaku yang terlihat dalam kode. Pengujian di bawah adalah skenario penerimaan kecuali hasil eksekusi dinyatakan pada laporan verifikasi klon.

Petugas menugaskan pewawancara pada satu registrasi. Pewawancara membuka detail penugasan untuk mencatat rekomendasi.

| Area | Implementasi dalam snapshot |
|---|---|
| Antarmuka | Detail registrasi admin, daftar /wawancara, detail /wawancara/[id] serta Home dan kalender pribadi pewawancara. Penjadwalan oleh BPE tampil pada kalender desktop yang berwenang. |
| Izin | Penjadwalan atau pembatalan memerlukan BPE/admin. Di HP, catatan hanya dapat dibuka/disimpan untuk penugasan akun tersebut. Di desktop /admin/wawancara, Super Admin dapat memeriksa semua penugasan dan mengisi catatan. BPE menjadwalkan wawancara melalui detail pendaftaran. |
| Data dan layanan | registration_sk, auth_account, profile_role dan interview_schedule. jadwalkan/batalkanJadwal/simpanCatatan merupakan Server Actions. Tautan WA dibuka dari peramban petugas. |

## Alur dan aturan bisnis

1. Pilih akun pewawancara yang lolos interviewerAccess, waktu WIB, mode online/onsite dan informasi pertemuan. Simpan ID akun serta profil pewawancara.
2. Pewawancara mengisi catatan dan satu rekomendasi dari daftar yang diterima kode, lalu menandai sesi selesai. BPE dapat membatalkan jadwal. Keputusan diterima/ditolak tetap aksi terpisah.

## Skenario penerimaan

- Dalam database uji, gunakan dua akun pewawancara dan jadwal berbeda. Periksa daftar, penyimpanan rekomendasi serta penolakan akses oleh akun tanpa penugasan.
- Bandingkan waktu yang ditampilkan dengan jadwal WIB yang dimasukkan. Pastikan keputusan keluarga belum otomatis berubah setelah rekomendasi.

## Batas dan keputusan terbuka

- Pemeriksaan ketersediaan pewawancara pada jam yang bertabrakan tidak ditemukan dalam jadwalkan. BPE dapat mengganti jadwal lewat pembatalan dan pembuatan jadwal baru di detail pendaftaran. Kebijakan penguncian catatan setelah selesai membutuhkan keputusan produk.

## Sumber implementasi

- `src/app/admin/pendaftaran/actions.ts`
- `src/db/interviewer-access.ts`
- `src/app/(staff)/wawancara/[id]/actions.ts`
- `src/app/(staff)/wawancara/page.tsx`
- `src/lib/wa.ts`
- `src/components/interview/list.tsx`

Wawancara adalah tugas pelayanan Member. Akun yang juga memiliki penugasan Staff tetap menemukan **Wawancara saya** pada bagian Member di Home. Periksa [aturan sumber dan izin kalender](../calendar.md) saat mengubah jadwal atau penugasan.

## Pengurutan pada halaman Admin

Pada daftar wawancara Admin, **Urutkan** mengurutkan kartu di dalam kelompok Akan datang dan Selesai. Kolom pilihan mencakup waktu, pasangan, SK, tempat dan status. Pada rincian, daftar anak juga dapat diurutkan.

## Tampilan Admin, Desember 2026

Pada daftar wawancara Admin, pilih kartu dengan mouse atau keyboard untuk membuka penugasan. Status fokus mengidentifikasi kartu aktif. Saat menjadwalkan wawancara dari detail pendaftaran, gunakan label isian untuk membedakan data jadwal. Perilaku portal pewawancara tetap mengikuti panduan layanan HP.
