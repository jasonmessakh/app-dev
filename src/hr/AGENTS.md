# Layanan cuti, izin, dan sakit

Ikuti AGENTS.md di akar proyek.

1. Telusuri actions/leave.ts atau actions/admin.ts menuju layanan; perlakukan auth.ts sebagai pintu ke hr_account_directory. Periksa employee_id, peran, status dan hubungan pelapor pada data target.

2. Perubahan hitung cuti dimulai dari domain.ts, preview dan jalur submit/decide di leave-service.ts. Jaga alokasi saldo, ledger, perubahan status, notifikasi dan audit dalam batas transaksi yang sesuai. Bandingkan pratinjau dan hasil pengajuan untuk tanggal yang sama.

3. Gunakan proof-storage.ts untuk bukti privat. Periksa akses detail/unduhan, pembersihan setelah kegagalan dan hasil konkurensi. Jangan mencatat isi bukti.

4. Jalankan test:hr untuk aturan murni dan test:hr:db pada basis data terisolasi untuk transaksi, penolakan akses, saldo dan laporan. Jika UI HR juga berubah, baca src/app/hr/AGENTS.md.
