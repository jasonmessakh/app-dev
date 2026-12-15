---
name: design-ui-ux
description: Menyesuaikan tata letak, sistem visual, interaksi dan aksesibilitas Eunike pada ruang Admin dan portal keluarga serta staf.
---

# Desain antarmuka dan interaksi

1. Identifikasi rute, peran dan tugas operator. Untuk ruang Admin, termasuk Pengaturan Cuti, login Admin dan ganti sandi Admin, mulai dari [pedoman UI/UX Admin](../../../docs/ui-ux/Pedoman_UI_UX_Admin.md). Untuk pendaftaran publik dan portal Member/Staff, gunakan [pedoman merek yayasan](../../../docs/brand/Brand.pdf) dan [panduan navigasi portal](../../../docs/CHECKPOINT_PORTAL_KALENDER.md).

2. Pilih contoh dari layar yang disetujui. Untuk Admin, telusuri `src/app/admin/ui.tsx`, `src/components/admin-sort.tsx`, `StaffShell` dan [inventaris komponen](../../../docs/ui-ux/components.md). Batasi perubahan gaya pada area yang benar saat memakai komponen bersama.

3. Gunakan label Indonesia yang terlihat, tujuan tautan yang jelas dan tanda fokus keyboard. Periksa hover, urutan tab, nilai kosong, galat simpan, data panjang, tabel lebar, cakupan ekspor dan akses per peran.

4. Catat rute, viewport, keadaan pengguna, perintah uji serta batas pengamatan. Perbarui panduan modul dan [catatan implementasi](../../../docs/qa/implementasi-pedoman-admin.md) ketika perilaku Admin berubah.
