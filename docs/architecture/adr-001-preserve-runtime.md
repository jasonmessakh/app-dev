# ADR 001 • Mempertahankan batas runtime pada clone

**Keputusan untuk paket clone.** Pertahankan App Router, struktur URL, source SQL, dua jalur akses DB, dua kerangka UI dan format artefak standalone. Tambahkan dokumentasi dan alat pemeliharaan di luar jalur permintaan aplikasi.

**Konteks.** Kebutuhan pekerjaan mengutamakan kompatibilitas. Posisi folder menentukan URL Next. Group rute mengatur redirect dan layout. Model sesi portal memiliki pemetaan peran ke direktori HR. Form versi lama terikat ke jawaban. Aksi SK memakai transaksi Drizzle sedangkan HR memakai transaksi pg dan dua lokasi penyimpanan terpisah. Mengubah salah satu kontrak ini memiliki konsekuensi bagi hasil lama dan pengguna yang sedang bekerja.

**Alternatif yang ditinjau.** Menyatukan semua akses data menjadi satu ORM akan menyentuh transaksi, query view, penanganan angka/tanggal dan pengujian HR. Menggabungkan kedua shell akan mengubah tampilan keluarga dan navigasi kerja. Keduanya dapat menjadi pekerjaan terpisah setelah ada kebutuhan produk, uji migrasi dan uji penerimaan.

**Konsekuensi.** Pengembang berikutnya menggunakan modul yang sudah menaungi alur terkait. Pengujian lintas domain perlu menyertakan role portal/HR, record lama dan baru, penyimpanan lampiran, serta layout publik dan staf. Keputusan ini mencatat pilihan clone saat ini. Riwayat alasan pemilihan teknologi oleh penulis aplikasi awal tetap UNKNOWN.

**Bukti.** `src/components/{brand-shell,staff-shell}.tsx`, `src/db/index.ts`, `src/hr/db.ts`, `src/lib/auth.ts`, `src/lib/forms-db.ts`, `src/hr/leave-service.ts`, `drizzle/hr-directory.sql`, `next.config.ts`, `Dockerfile`.
