# Verifikasi paket gabungan | 30 November 2026

Source aktif menggunakan unggahan Eunike-SuperApp-2027-HR.zip sebagai dasar. Perubahan Tahap 1 dipulihkan dari riwayat sesi. Salinan ZIP dasar tersedia di arsip. Dokumen awal yayasan disalin dari Paket_Dokumentasi_Eunike_SuperApp_2027.zip dan dipertahankan dalam format aslinya. Peta modul dan checkpoint berada di luar arsip dasar agar dapat dibaca langsung.

| Pemeriksaan saat pengemasan | Hasil |
|---|---|
| Instalasi dependensi dari package-lock.json | Lulus dengan npm ci --legacy-peer-deps |
| Pemeriksaan TypeScript dan kompilasi Next.js produksi | Lulus |
| Uji domain HR | 8 lulus |
| Migrasi dan seed database PostgreSQL 17 baru | Lulus |
| Uji integrasi HR pada database khusus tes | 16 subuji dan 1 pengujian induk lulus |
| Uji integrasi SK | Lulus untuk keluarga baru, anak kedua, pemeriksaan manual dan aktivasi serentak |
| Integritas arsip | CRC diperiksa untuk setiap entri. Nama file unik, path relatif, dan ada satu root proyek. Isi semua file keluaran dicocokkan dengan file sumber yang dikemas. Kesembilan dokumen yayasan dibandingkan byte demi byte dengan entri dalam ZIP unggahan. |

Uji browser Tahap 2 pada build produksi lokal, termasuk akun lintas modul, sidebar desktop, menu HP, hak akses dan alur publik, tercatat dalam CHECKPOINT_AKUN_DAN_TEMPLATE.md. UAT yayasan dan deployment VPS masih terbuka.
