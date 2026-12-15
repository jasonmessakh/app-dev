---
name: audit-security
description: Meninjau secara defensif autentikasi, otorisasi, kerahasiaan data dan batas penyimpanan dalam sumber Eunike.
---

# Audit defensif

1. Petakan titik masuk publik, sesi, export, server action, upload, unduhan dan data sensitif yang mengalir. Pilih aktor serta aset yang dilindungi.

2. Baca src/lib/auth.ts, src/lib/portal-roles.ts dan src/hr/auth.ts. Ikuti guard di setiap operasi dan filter kepemilikan/penugasan sampai query data.

3. Periksa masa sesi, akun nonaktif, wajib ganti sandi, cakupan token keluarga, penolakan lampiran serta lokasi direktori privat. Telaah service worker dan cache terhadap respons berisi data pribadi.

4. Catat kondisi temuan, dampak yang masuk akal, bukti jalur/simbol dan mitigasi. Bedakan kelemahan teramati, celah bukti dan kontrol yang telah diverifikasi.

5. Verifikasi perbaikan dengan fixture sintetis, akun uji peran minimum dan pengujian perilaku yang diizinkan/ditolak. Tulis hasil tersanitasi ke dokumentasi keamanan.

## Pendaftaran Anak dan aktivasi SK

Pastikan login Member, peran orang tua, keluarga dan hak pengaju diperiksa ulang di server. Periksa penolakan akses anak, keluarga lain dan hubungan ambigu dengan data sintetis. Jangan masukkan token undangan atau data pribadi ke bukti pengujian. Sandi awal orang tua baru harus diganti sebelum akses portal. Pertahankan sandi akun lama. Lihat [Tahap 0](../../../docs/qa/tahap-0.md).
