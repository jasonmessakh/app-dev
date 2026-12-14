# Status implementasi v0.1.0

Tanggal: 17 November 2026. “Tersedia” berarti ada implementasi kode dan pemeriksaan yang disebut dalam VALIDATION.md, bukan jaminan seluruh skenario telah melalui UAT atau sudah terpasang di produksi.

| Kebutuhan | Status | Catatan |
| --- | --- | --- |
| Next.js + Node.js + PostgreSQL | Tersedia | Server Actions, tidak ada API terpisah |
| Admin TailAdmin; portal anggota Tailwind | Tersedia | Logo/palet/font mengikuti berkas brand |
| Layout anggota responsif | Diimplementasikan | Pemeriksaan browser/mobile langsung belum berhasil di lingkungan ini |
| Multi-role dan pengelolaan akun | Tersedia | Akun nonaktif, reset password oleh admin, ganti password pertama |
| Atasan 1 mengajukan sebagai karyawan | Tersedia | Perlu role KARYAWAN; keputusan harus oleh orang lain |
| Atasan 2 | Belum aktif | Role dapat disimpan; tidak memberi kewenangan approval |
| Delapan jenis cuti/sakit/izin | Master tersedia | Hanya tahunan aktif awal; tujuh lainnya perlu kebijakan lalu diaktifkan |
| Kuota bebas/wajib per tahun/departemen | Tersedia | Pratinjau, perubahan kuota dan ledger; tanpa prorata individu |
| Carry-over dan expiry | Tersedia | Default usulan 31 Maret; dapat dipilih saat menerbitkan hak; expiry terbit dikunci |
| Hari kerja empat departemen | Tersedia | Berdasarkan tanggal dan penempatan |
| Libur nasional/yayasan | Tersedia manual | Harus dimasukkan admin dan diverifikasi per tahun; bukan sinkronisasi otomatis |
| Preview saldo sebelum kirim | Tersedia | Server menghitung ulang saat submit; pending mereservasi saldo |
| Approval Atasan 1 dan HRD | Tersedia | Scope dan larangan self approval diperiksa server |
| Penarikan dan pembatalan | Tersedia sebagian | Pending dapat ditarik; approved pribadi mendatang melalui persetujuan; koreksi masa lalu belum tersedia |
| Cuti wajib otomatis | Tersedia sebagian | Publikasi batch, cek libur/konflik/saldo; revisi atau pembatalan batch belum tersedia |
| Rekap HRD | Tersedia | Tahunan/bulanan, departemen, kategori, detail dan CSV |
| XLSX/PDF laporan | Belum tersedia | CSV dapat dibuka pada spreadsheet |
| Bukti sakit | Tersedia dasar | PDF/JPEG/PNG 5 MiB privat; belum ada malware scanner/retensi otomatis |
| Setengah hari | Tersedia konfigurasi | Pagi/siang; izin per jam belum tersedia |
| Notifikasi | Dalam aplikasi | Email/WhatsApp/push belum tersedia |
| Draft | Perlindungan perubahan belum disimpan | Belum disimpan lintas perangkat/sesi |
| Penempatan departemen | Tersedia dasar | Perubahan efektif hari ini; jadwal mutasi mendatang dan koreksi histori belum tersedia |
| Kebijakan dan audit | Tersedia dasar | Audit konfigurasi dan keputusan; UI filter audit lanjutan belum tersedia |
| Impor karyawan/saldo lama | Belum tersedia | Setup melalui admin; migrasi data nyata perlu proses rekonsiliasi khusus |
| Pemulihan akun | Oleh admin | Reset email mandiri/MFA belum tersedia |
| Backup dan penjadwalan | Panduan saja | Belum dikonfigurasi ke server yayasan |
| Deployment produksi | Belum dilakukan | Membutuhkan hosting Node.js/PostgreSQL dan konfigurasi domain/HTTPS |

## Keputusan bisnis yang masih perlu ditetapkan untuk penggunaan nyata

- Tanggal expiry final yayasan: implementasi menggunakan rekomendasi 31 Maret sampai ada perubahan kebijakan.
- Durasi, dasar hari kerja/kalender, potongan saldo dan kewajiban surat setiap jenis selain tahunan.
- Tanggal wajib yang pasti per tahun/departemen dan siapa yang mendapat pengecualian.
- Kelayakan karyawan baru, prorata, saldo awal dan tanggal go-live.
- Daftar akun, departemen, hubungan atasan, minimal satu HRD pengganti yang tidak menyetujui diri sendiri.
- Izin akses bukti medis, lama penyimpanan dan tata cara koreksi oleh HRD.

Angka contoh master bukan pengesahan kebijakan atau kesimpulan kepatuhan hukum. Penetapan aturan organisasi tetap menjadi tanggung jawab pengelola yayasan.
