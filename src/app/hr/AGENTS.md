# Halaman HR

Ikuti AGENTS.md di akar proyek. Untuk layar administrasi, gunakan [Pedoman UI/UX Admin](../../../docs/ui-ux/Pedoman_UI_UX_Admin.md) dan pola kontrol bersama. Bedakan perlakuan Admin dari tampilan portal pada komponen yang dipakai bersama.

1. Baca src/hr/AGENTS.md untuk perubahan yang memanggil layanan cuti. Tentukan segmen (portal) atau admin berdasarkan aktor. Periksa guard halaman di layout/page dan guard mutasi di src/hr/actions.

2. Pakai komponen pada src/hr/components dan shell pada layout aktif. Uji akun tanpa penugasan, ganti sandi awal, pegawai biasa dan aktor persetujuan yang sesuai. Pertahankan akses detail dan unduhan khusus pemilik atau pemeriksa yang berhak.
