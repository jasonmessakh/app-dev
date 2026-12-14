# Komitmen persembahan anak

**IMPLEMENTED_UNVERIFIED** · CONFIRMED untuk keberadaan dan perilaku yang terlihat dalam kode. Pengujian di bawah adalah skenario penerimaan kecuali hasil eksekusi dinyatakan pada laporan verifikasi klon.

BPE mencatat janji persembahan per anak per semester dan melihat total komitmen aktif.

| Area | Implementasi dalam snapshot |
|---|---|
| UI | /admin/persembahan?p=YYYY-S1 atau YYYY-S2. Tabel berasal dari profil dengan isRoleChild, termasuk yang belum memiliki nominal. |
| Data dan kontrak | profile, persembahan. simpanPersembahan melakukan upsert per periode/profil. salinPeriodeSebelumnya memakai onConflictDoNothing. Aktivasi SK dapat menjadi sumber baris awal. |
| Izin | Pada pintu Admin, halaman memeriksa kewenangan Admin BPE atau Super Admin sebelum mengambil daftar anak dan nominal. Aksi simpan dan salin semester memeriksa kewenangan itu kembali. Akun yang hanya memiliki peran Admin HRD atau Finance tidak mendapatkan akses ke halaman atau aksinya. |

## Alur dan aturan bisnis

1. Pilih semester. Januari–Juni adalah S1 dan Juli–Desember S2 dalam waktu Jakarta.
2. Isi nominal dan status. Aksi mengambil digit nominal, membatasi maksimum dua miliar, dan menyimpan kosong sebagai NULL. Total hanya menghitung nominal baris aktif.
3. Salin semester sebelumnya menyalin profil, virtual account, nominal dan status. Nilai yang sudah dicatat untuk semester sasaran dipertahankan.

## Skenario penerimaan

- Siapkan anak A dan B dengan nominal lama, lalu ubah A pada semester baru. Salin semester lama dua kali dan periksa nominal A serta jumlah baris B.
- Masuk melalui pintu Admin dengan akun yang hanya memiliki tugas HRD. Buka /admin/persembahan langsung dan pastikan data anak serta total komitmen tidak tampil. Ulangi dengan Admin BPE untuk melihat periode yang sama.
- Bandingkan periode pembukaan aplikasi pada akhir Juni dan awal Juli dengan periode definisi bisnis.

## Batas dan keputusan terbuka

- Bukti penerimaan, transaksi bank, rekonsiliasi dan laporan kas merupakan kebutuhan berbeda. Belum ada integrasi pembayaran pada alur ini.

## Sumber implementasi

- `src/app/admin/persembahan/actions.ts`
- `src/app/admin/persembahan/page.tsx`
- `src/lib/periode.ts`
- `src/lib/sk-activation.ts`

## Pengurutan pada halaman Admin

Kepala tabel pada halaman Admin mengurutkan komitmen periode terpilih menurut nama anak, tanggal lahir, nominal numerik atau status. Pilih kolom yang sama untuk membalik urutan. Ringkasan total dihitung dari seluruh komitmen pada periode itu.

## Tampilan Admin, Desember 2026

Gunakan pilihan periode untuk meninjau komitmen pada bulan yang dikehendaki. Nama aksesibel kontrol periode menjelaskan tujuan navigasi. Isian dalam tabel membedakan anak yang sedang disunting. Saat memeriksa keyboard, telusuri dua baris dengan nama berbeda agar konteks tiap kontrol terlihat.
