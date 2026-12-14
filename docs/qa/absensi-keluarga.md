# Penerimaan absensi keluarga dan kebijakan tipe grup

Gunakan keluarga dan nama samaran pada PostgreSQL lokal terisolasi. Untuk uji upgrade, ambil daftar peserta, status, versi dan hasil pelaporan sebelum memasang 0007. Gunakan data asli sesi yang sama untuk pembanding setelah migrasi. Uji akses melalui URL dan pengiriman langsung, termasuk setelah pencabutan peran.

| Skenario | Pelaksana | Langkah dan hasil yang diharapkan |
|---|---|---|
| SKA-01 — Aktivasi keluarga | BPE | Aktifkan dari dua tab. Cocokkan ID profil dan relasi grup ayah, ibu serta kedua anak. Anak menjadi anggota. Setiap orang tua terhubung sekali sebagai pendamping. Akun dan penugasan yang sudah ada dipertahankan. |
| SKA-02 — Keluarga lama dan penghentian penugasan | Super Admin dan BPE | Pratinjau lalu terapkan rekonsiliasi. Ulangi. Pindahkan anak satu per satu, kemudian buka sesi baru. Dampak hanya pada relasi terverifikasi. Saudara yang tersisa mempertahankan penugasan otomatis. Setelah anak terakhir keluar, relasi manual dan peran lain terjaga. |
| SKA-03 — Kehadiran independen | Pengurus Balita | Tandai ayah hadir. Periksa dua anak. Isi anak satu per satu dan amati bagian Guru. Status anak tetap independen. Satu presensi ayah dirujuk dari keluarga dan guru. Anak dengan keluarga belum pasti dapat dicatat. |
| SKA-04 — Tamu dan koreksi | Pengurus Balita | Isi satu nama tamu, coba tambah nama kedua, lalu ubah kehadiran salah satu orang tua atau anak. Ulangi dengan penghapusan tamu eksplisit. Maksimal satu nama per anak dan sesi. Perubahan yang bertentangan ditolak hingga tamu dihapus. Tamu tidak menambah penyebut anak. |
| SKA-05 — Kelas anak dan guru | Pengurus Anak Kecil/Besar dan BPE | Buka sesi kedua kelas. Pada kelas berisi anak, selesaikan pencatatan anak dan sisakan guru belum dicatat. Bandingkan laporan. Kelas tanpa anak tidak membuka sesi. Kelas lain menampilkan Anak dan Guru terpisah tanpa kolom pendamping. Hasil anak dapat lengkap sebelum guru. |
| SKA-06 — Grup dewasa dan peran rangkap | Super Admin dan pengurus | Buka sesi mode gabungan, ubah konfigurasi tipe untuk sesi berikut dan cocokkan orang unik pada laporan. Mode gabungan menghitung satu orang sekali. Hanya peserta yang termasuk dalam kebijakan pada pembukaan sesi masuk penyebut. |
| SKA-07 — Riwayat dan pergantian tipe | Super Admin dan BPE | Simpan rekap awal, ganti tipe, buka sesi baru, lalu buka detail masing-masing dan unduh Excel. Sesi lama memakai peserta asli. Susunan Balita dan Anak Kecil mengikuti sesi masing-masing. Bagian laporan dan Excel memakai pertemuan yang relevan. |
| SKA-08 — Izin dan permintaan lintas grup | BPE, HRD, Member dan pengurus dua grup | Buka URL Admin langsung, kirim perubahan tipe dan rekonsiliasi tanpa kewenangan. Coba simpan peserta atau tamu dari sesi lain dan ulangi setelah pencabutan tugas. Hanya Super Admin mengubah konfigurasi dan merekonsiliasi. Pengurus berwenang bekerja di grup aktifnya. Tidak terjadi mutasi dari permintaan yang ditolak. |
| SKA-09 — Konkurensi dan pembekuan | Super Admin dan dua pengurus | Kirim versi lama sesudah penyimpanan pertama, termasuk tamu. Ulangi saat konfigurasi dan pembukaan sesi beririsan. Sesi menggunakan satu kebijakan konsisten. Perubahan versi lama ditolak. Tidak ada profil, kunjungan atau sesi rangkap karena pengiriman ulang. |
| SKA-10 — Ekspor dan kalender | BPE, Super Admin dan pengurus | Bandingkan angka, nama, tanggal WIB dan lingkup peran dengan Excel. Periksa kalender sebelum dan sesudah pengisian. Kegiatan catatan saja berada di luar angka semester. Konten keluarga berada dalam lingkup yang diizinkan. Pencatatan peserta tidak menambah agenda kalender. |

| SKA-11 — Pengaturan tipe resmi | Super Admin, BPE dan pengurus | Buka sesi pertama dengan aturan awal Balita. Ubah tipe resmi Anak Kecil menjadi Anak saja, simpan, lalu pindahkan grup ke tipe tersebut. Buka sesi kedua pada semester yang sama. Bandingkan dua roster, matriks dan Excel. Sesi pertama mempertahankan keluarga dan guru, sesi kedua mengikuti pengaturan tersimpan tujuan. Ulangi perubahan kebijakan pada UUID Balita dan Anak Besar. BPE hanya dapat melihat aturan. |

| SKA-12 — Kelas keluarga dan matriks gabungan | Super Admin, pengurus dan BPE | Pertahankan kelas keluarga. Simpan **Anak dan guru dalam satu laporan** dan buka sesi. Isi anak serta orang tua, biarkan satu guru belum dicatat, lalu bandingkan laporan dan Excel. Matriks Anak dan Guru tetap belum lengkap sampai guru diisi. Orang tua yang juga guru muncul sekali di matriks dan dirujuk pada rincian keluarga. Ulangi dengan **Anak saja** untuk sesi berikutnya dan periksa pencatatan keluarga tetap tersedia. |

## Pelaksanaan pengujian

Uji perhitungan dan Excel dengan `npm run test:sk:member-report`. Periksa transaksi melalui `npm run test:sk:member-db`, `npm run test:sk:db`, `npm run test:groups` dan `npm run test:calendar:db`. Untuk uji browser, aplikasi dan database harus menunjuk instalasi lokal yang sama. Skenario dan kolom bukti penerimaan tersedia di [matriks yayasan](../dokumentasi-yayasan/06_Matriks_UAT.xlsx). Persetujuan operasional diisi oleh penguji yayasan.

Untuk uji migrasi 0007 dan keluarga lakukan pula pengujian pada `tests/sk/attendance-policy-migration.integration.ts` dan `tests/sk/companions.integration.ts`. Periksa hostname loopback, protokol PostgreSQL dan nama database aktual berakhiran `_test`. Suite HR yang mensyaratkan nol akun dijalankan sebelum suite SK bila memakai basis uji yang sama.

Perintah khusus rilis meliputi `npm run test:sk:policy-migration` untuk upgrade dan `npm run test:sk:class-ui` untuk alur perubahan tipe kelas di Chromium. `test:sk:member-db` meliputi `tests/sk/attendance-family-roster.integration.ts` selain pengujian sesi serta laporan. [Strategi uji dan urutan pemasangan](strategy.md).

`tests/sk/group-management.integration.ts` memeriksa penyesuaian pengaturan awal pada UUID resmi SK Anak Kecil oleh Super Admin. Jalankan dengan `npm run test:groups`. Uji browser dan UAT SKA-11 membandingkan dua sesi pada semester yang sama serta hasil ekspornya.

[Hasil verifikasi rilis dan daftar berkas](verifikasi-rilis-absensi-sk.md).
