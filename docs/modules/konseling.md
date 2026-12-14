# Konseling

**PLACEHOLDER** · CONFIRMED untuk keberadaan dan perilaku yang terlihat dalam kode. Pengujian di bawah adalah skenario penerimaan kecuali hasil eksekusi dinyatakan pada laporan verifikasi klon.

Konseling tersedia sebagai nama layanan serta kode peran pada data referensi.

| Area | Implementasi dalam snapshot |
|---|---|
| Navigasi | Kartu pada beranda Admin BPE atau Super Admin menuju maintenance dengan parameter f=Konseling. |
| Data dan izin | Referensi peran konselor dan konselor_admin serta flag profil tersedia. Tidak ditemukan tabel kasus/sesi atau endpoint yang memberikan akses ke catatan konseling. |

## Alur dan aturan bisnis

1. Beranda Admin menampilkan kartu bagi pengguna dengan kewenangan pengelolaan SK. Halaman tujuan menyatakan fitur sedang dikembangkan.

## Skenario penerimaan

- Buka kartu dari beranda Admin sebagai pengelola SK dan periksa halaman tujuannya. Skenario klinis atau akses dokumen kasus memerlukan rancangan tersendiri.

## Batas dan keputusan terbuka

- Alur permohonan, penugasan, persetujuan, retensi dan kerahasiaan adalah NEEDS_CONFIRMATION.

## Sumber implementasi

- `src/app/admin/home/page.tsx`
- `src/db/reference-data.ts`

## Tampilan Admin, Desember 2026

Di pemilih modul Admin, fokus keyboard menandai kartu aktif. Kartu Konseling tetap membuka status pemeliharaan. Kontrol kembali membawa operator ke pemilih modul.
