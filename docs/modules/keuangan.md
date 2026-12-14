# Keuangan penuh dan payroll

**NOT_IMPLEMENTED** · CONFIRMED untuk keberadaan dan perilaku yang terlihat dalam kode. Pengujian di bawah adalah skenario penerimaan kecuali hasil eksekusi dinyatakan pada laporan verifikasi klon.

Inventaris menemukan kode finance dan komitmen persembahan. Modul transaksi keuangan atau payroll operasional belum ditemukan.

| Area | Implementasi dalam snapshot |
|---|---|
| Data dan integrasi | Persembahan menyimpan komitmen per anak/semester. HR memiliki pegawai dan saldo cuti. Pencatatan gaji, slip, jurnal, pembayaran dan rekonsiliasi belum memiliki kontrak terverifikasi. |
| UI dan kewenangan | /admin/persembahan memakai guard BPE/admin. Role finance dalam seed belum membentuk permission matrix transaksi atau payroll. |

## Alur dan aturan bisnis

1. Alur yang dapat ditelusuri saat ini ialah aktivasi anak atau input petugas ke komitmen semester. Tidak ditemukan alur lanjutan dari komitmen ke penerimaan kas atau dari cuti ke perhitungan gaji.

## Skenario penerimaan

- Gunakan uji fitur persembahan untuk memeriksa alur yang telah ada. Angka komitmen tidak boleh dilaporkan sebagai kas yang sudah diterima.
- Untuk kebutuhan payroll baru, definisikan pemilik data, periode dan kontrak pertukaran sebelum menyusun tes transaksi.

## Batas dan keputusan terbuka

- Ruang lingkup pembayaran, integrasi bank, penggajian, pajak dan otorisasi transaksi adalah UNKNOWN.

## Sumber implementasi

- `src/app/admin/persembahan/actions.ts`
- `src/db/schema-admin.ts`
- `src/db/reference-data.ts`
- `PETA_MODUL_EUNIKE.md`
