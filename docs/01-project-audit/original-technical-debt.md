# Utang teknis dan persoalan yang dapat ditelusuri

| Prioritas usulan | Fakta sumber | Dampak dan kriteria penyelesaian |
|---|---|---|
| 1. Bukti pembayaran SK | src/lib/storage.ts menulis ke direktori unggahan. Detail admin menunjukkan tautan bukti, tetapi inventaris Route Handler hanya berisi dua ekspor CSV. | PROPOSED: sediakan pengambilan privat dengan guard dan uji dokumen ada/hilang serta akses pengguna yang sesuai. Periksa pula apakah proxy instalasi lama menyediakan jalurnya. |
| 1. Privasi undangan keluarga | Halaman admin Visi Misi membuat undangan yang memuat data keluarga. Formulir token tidak menyimpan waktu kedaluwarsa. | NEEDS_CONFIRMATION: sepakati masa berlaku, pemulihan tautan lama dan prosedur penggantian sebelum mengubah perilaku. Lihat analisis keamanan. |
| 2. Integritas versi formulir | Tambah pertanyaan memeriksa seksi, sedangkan sebagian batas pengeditan versi terbit bergantung pada UI. | PROPOSED: tegakkan aturan draf di semua mutasi dan uji kestabilan formulir yang sudah memiliki respons. |
| 2. Penulisan lintas baris | simpanAbsen memperbarui satu pasangan per operasi. submitIsian menulis respons versi setelah update bersyarat. | INFERRED: permintaan terputus atau bersamaan dapat menghasilkan data yang perlu direkonsiliasi. Verifikasi dengan uji data sintetis sebelum memperkenalkan transaksi dan idempotensi baru. |
| 2. Pemulihan lampiran | Bukti pembayaran disimpan sebelum transaksi pendaftaran selesai, dan backup logis PostgreSQL tidak mencakup volume file. | PROPOSED: lengkapi latihan restore dengan pemeriksaan silang file dan baris serta perencanaan pembersihan berkas terlantar. |
| 3. Menu dan guard | Pilihan layanan didefinisikan di halaman staf, admin dan StaffShell. Kartu maintenance serta kewenangan mutasi tidak selalu sama dengan visibilitas menu. | Usulkan daftar modul bersama setelah matriks peran dan perilaku per kelompok sudah disepakati. |
| 3. Jalur layan ekspor | Ekspor pendaftaran membaca seluruh rekaman terkait dan melakukan pencocokan di memori. | UNKNOWN: kebutuhan volume dan waktu maksimum. Ukur dengan data sintetis representatif sebelum mengubah kueri, urutan atau kolom. |
| 3. Operasi | Compose menentukan nama container, volume persisten, port dan APP_URL. db:expire tersedia sebagai perintah. | Verifikasi isolasi antarinstalasi, URL publik, jadwal kedaluwarsa saldo dan pemantauan operator di lingkungan tujuan. |

Bukti per guard, kueri, tabel dan alur disusun di [laporan keamanan](original-security-analysis.md), [inventaris modul](original-module-inventory.md) dan [peta arsitektur](original-architecture-analysis.md). Prioritas ini berupa usulan teknis untuk pemilik sistem.
