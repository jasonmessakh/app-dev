---
name: sync-documentation
description: Menyinkronkan dokumentasi modul, data, API, izin dan antarmuka setelah perubahan kode atau koreksi temuan.
---

# Sinkronisasi dokumentasi

1. Baca docs/development/documentation-sync.md dan diff berkas. Pilih semua baris matriks yang sesuai, termasuk perubahan tidak langsung pada konsumen.

2. Cocokkan setiap klaim dengan file/simbol yang baru, pisahkan keadaan awal dan baru, serta tetapkan status bukti dan implementasi.

3. Sunting panduan modul yang perilakunya berubah dalam revisi kode yang sama. Catat modul baru di peta modul dan indeks. Bila modul memiliki jadwal, perbarui kontrak kalender dan uji hak lihat di portal pribadi dan admin.

4. Gunakan docs/dokumentasi-yayasan/README.md untuk menemukan panduan operasional. Sesuaikan spesifikasi, SOP, runbook, kamus data atau matriks UAT sesuai dampak. Terbitkan ulang buku PDF jika Word sumbernya berubah. Rekam perubahan pada changelog dan bedakan hasil uji teknis dengan persetujuan yayasan.

5. Jalankan `npm run check:docs` dan periksa perubahan relatif terhadap revisi dasar Git atau folder ZIP rilis sebelumnya sesuai docs/development/documentation-sync.md. Cocokkan isi penjelasan, contoh dan hak akses dengan implementasi. Pada tahap serah terima, laporkan dokumen yang diperbarui, bukti pengujian dan langkah yang masih memerlukan verifikasi pengguna.

## Pendaftaran Anak dan aktivasi SK

Saat mengubah Pendaftaran Anak, perbarui modul pendaftaran, aktivasi, grup, identitas dan formulir yang terdampak. Cocokkan SOP, kamus data, matriks UAT dan PDF yayasan. Pisahkan status pengujian teknis dari hasil UAT yayasan. Jalankan `npm run docs:generate`, `npm run check:docs` serta `python3 tools/database_docs.py --check` bila skema berubah. Lihat [Tahap 0](../../../docs/qa/tahap-0.md).
