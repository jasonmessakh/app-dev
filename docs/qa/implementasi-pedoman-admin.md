# Implementasi pedoman Admin Eunike

## Edisi 2 · Penyeragaman alur Admin

Basis perubahan: `Eunike_2027_Implementasi_UI_Admin.zip`. Audit pada paket itu menemukan tautan lama pada sedikitnya 16 dari 34 halaman internal yang dijelajahi. Dua layar akses dan empat pengalihan diuji secara terpisah. Jumlah ini menggambarkan keadaan **sebelum** penyeragaman. [Pedoman edisi 2](../ui-ux/Pedoman_UI_UX_Admin.md) memuat kriteria untuk rilis ini serta modul mendatang.

| Area yang ditinjau | Pemeriksaan ketika merilis |
|---|---|
| Masuk, pemilih modul, ganti sandi, sidebar, menu ponsel, pemeliharaan | Gunakan tiga sesi terpisah untuk Super Admin, BPE dan HRD. Jalankan navigasi dengan keyboard. Pastikan menu dan tujuan langsung mengikuti izin aktual. Buka Konseling dan kembali ke pemilih. |
| Dasbor SK, Visi Misi, Pendaftaran dan detail | Tes tautan nama pasangan, filter, urutan serta kedua jenis ekspor. Di Visi Misi, cek tujuan tombol WhatsApp tanpa mengirim pesan. Buka detail berisi lampiran. |
| Dua alur absensi, daftar ulang, persembahan dan wawancara | Buka **Isi absen** pada sesi calon SK. Untuk laporan anggota, pilih grup/semester, urutkan, buka P1, lalu tutup rincian dan periksa urutan. Buka **Kelola** di Daftar Ulang, pilih periode persembahan dan telusuri kartu wawancara. |
| Grup, keluarga, akun, data pegawai dan pengaturan aplikasi | Buka nama grup dan profil, telusuri jumlah penggunaan tipe. Bandingkan dengan tautan nama keluarga. Filter akun, buka data pegawai lalu kembali. Cek fokus pada panel pengaturan dan templat. |
| Form Builder dan pilihan formulir | Buka **Kelola** pada formulir yang sesuai. Uji label kontrol sesudah isian terisi dan navigasi keyboard pada draf uji. |
| Kalender | Pilih tanggal yang benar-benar memuat agenda dengan tujuan detail. Bandingkan keluaran BPE dan HRD. |
| Rekap HRD, rincian permohonan dan lima bagian Pengaturan Cuti | Balik arah **Nama karyawan** di dalam departemen. Cocokkan angka dan Excel. Buka jenis permohonan dari rekap harian. Cek Kebijakan, Kalender Kerja, Cuti Wajib, Jenis Pengajuan dan Audit HR. Periksa ulang keempat isian dasar, durasi, potongan serta nilai rekap. |

Untuk mengulang pemeriksaan, jalankan `npm run check:local` dan `npm run build`. Uji browser proyek mencakup `npm run test:admin:ui` dan `npm run test:family:ui` dengan aplikasi lokal aktif, PostgreSQL khusus uji berakhiran `_test` dan Chromium sesuai [strategi QA](strategy.md). Pemeriksaan manual di tabel melengkapi cakupan kedua skrip tersebut. Uji tampilan sempit dengan membuka halaman sejak awal pada lebar 360 atau 390 piksel. Pastikan hanya wadah tabel lebar yang perlu digeser untuk melihat kolom terakhir.

### Bukti pemeriksaan edisi 2

- `npm run check:docs -- --base-dir <proyek-rilis-sebelumnya>` lulus terhadap ekstraksi paket dasar. Pemeriksaan mencakup 217 berkas kode, tautan dokumen, pemetaan pemilik, indeks impor, 44 Server Actions pada 20 berkas, dan konsistensi dokumen yayasan yang diterbitkan.
- `npm run check:local` lulus. Selain TypeScript dan pemeriksaan dokumen, 45 pengujian lulus: 2 CSV SK, 3 laporan anggota SK, 14 pengujian HR, 3 ekspor Excel HRD, 20 pengujian portal dan 3 pengujian pengurutan Admin.
- `npm run build` berhasil membuat build produksi Next.js.
- `npm run test:admin:ui` dan `npm run test:family:ui` masing-masing lulus satu skenario di Chromium lokal. Skrip pertama menguji akun dan grup. Skrip kedua menguji akses ketiga layar direktori keluarga.
- Uji HRD dari layar login sampai simpan/baca ulang memverifikasi keempat isian Jenis Pengajuan pada jenis sintetis. Setengah hari berpotongan menghasilkan 0,5 hari pada saldo dan laporan. Izin dua/empat jam menghasilkan potongan 0 dan nilai laporan 1. Saat hanya durasi jam dipilih, kontrol potongan terkunci dan nilai tersimpan adalah `NONE`. Dua kali pembalikan urutan nama lewat keyboard mengubah urutan pada empat departemen. Nilai pada sepuluh baris pegawai dan tiga kartu ringkasan tetap sama.
- Penelusuran build lokal dengan akun demo Super Admin, BPE dan HRD mencakup **34 halaman internal** pada lebar 1280 dan 390 piksel, total 68 kunjungan. Seluruh 94 pemeriksaan skrip lulus. Pencatat uji tidak melaporkan masalah, peringatan atau galat JavaScript. Pada kontrol yang diuji, tampilan biasa dan hover sama-sama bebas garis bawah. Pengujian khusus grup berisi data dan nama panjang pada lebar 360 serta 390 piksel menunjukkan lebar halaman tetap sesuai layar.
- Detail dinamis memakai data sintetis yang mewakili tiap jenis halaman. Hasil berlaku pada build lokal yang diperiksa. Konseling tetap memberi informasi pemeliharaan. Pengiriman pesan eksternal dan penerapan ke server produksi berada di luar cakupan pemeriksaan.

## Edisi 1 · Empat layar acuan

11 Desember 2026. Basis rilis: `Eunike_2027_Pedoman_Admin.zip`. Perubahan menyentuh antarmuka dan dokumentasi. Rilis ini memakai skema, migrasi, endpoint ekspor dan tindakan simpan yang sama dengan paket pedoman.

| Halaman | Pemeriksaan operator |
|---|---|
| Pendaftaran SK | Pilih status, klik judul kolom dua kali dan buka Detail pasangan. Filter ikut dalam URL saat berganti urutan. Cek unduhan CSV sesuai status. |
| Direktori Keluarga | Telusuri nama dengan mouse atau Tab, lalu buka dengan Enter. Ukuran teks tetap saat hover. Uji pencarian dan urutan jumlah anggota, termasuk navigasi keluarga berdasarkan ID. |
| Ruang Admin HRD | Buka rekap 2027, pilih filter, klik Nama karyawan. Arah A–Z dan Z–A hanya berlaku di dalam departemen. Kode serta nilai bulanan tetap terlihat. Ekspor mengacu pada data yang tersaring. |
| Jenis Pengajuan | Cek status, dasar hitung, maksimal hari, ambang bukti dan batas mundur. Ubah potongan, periksa setengah hari serta 2/4 jam, lalu simpan dan buka kembali jenis yang sama. |

Komponen pengurutan dipakai bersama pada tabel dan menu yang sudah menggunakan `SortLink`. Tautan objek pada daftar keluarga, anggota keluarga serta aksi Detail pendaftaran mengikuti pedoman. Filter dan pengurutan tabel harian HRD terpisah dari rekap bulanan. Pada Jenis Pengajuan, aturan saldo dan bobot rekap berasal dari fungsi domain HR yang digunakan aplikasi.

### Verifikasi edisi 1 pada data sintetis

- `npm run check:local` berhasil, termasuk TypeScript, pemeriksaan dokumen dan 45 pengujian lokal.
- PostgreSQL 17 pada basis latihan berakhiran `_test`: 26 tes integrasi HR, 4 tes direktori keluarga, serta 9 tes data demo lulus.
- Uji komponen React di Chromium berhasil untuk klik, fokus keyboard, hover tanpa garis bawah, pengurutan bulanan, penyegaran aturan dan percobaan simpan ulang. Pada pengujian komponen terisolasi, data dan aksi server memakai adaptor uji.
- Build produksi Next.js 15.5.29 berhasil. Pada server hasil build yang terhubung ke PostgreSQL uji, Chromium berhasil membuka keempat halaman setelah login. Pemeriksaan mencakup filter status dan CSV, pencarian keluarga dan tujuan tautan, pengurutan nama per departemen dan unduhan Excel, serta penyimpanan aturan dan pembacaan ulang dari basis data. Formulir Jenis Pengajuan juga diperiksa pada lebar 390 piksel.
- Uji browser resmi `npm run test:family:ui` dan `npm run test:admin:ui` masing-masing lulus satu skenario. Akun, basis data dan transaksi verifikasi menggunakan lingkungan lokal khusus uji.

## Pemeriksaan kebijakan absensi pada tipe grup

Pada ponsel dan desktop, buka daftar tipe sebagai Super Admin melalui keyboard, ubah satu tipe resmi dan satu tipe buatan, periksa umpan balik, lalu buka kembali. Coba tautan rekonsiliasi sebagai BPE dan HRD. Di laporan, bandingkan nama bagian, jumlah orang unik, rincian dan Excel dengan sesi sintetis. Skenario dan status penerimaan tersedia di [QA absensi keluarga](absensi-keluarga.md).

## Kelas BOR dan pengelolaan pertemuan

Pada desktop serta HP, periksa pemilihan relasi yang menyebut grup asal, identitas petugas, status pertemuan dan pratinjau pembatalan. Gunakan keyboard saat memilih tipe atau grup untuk QR, mencentang konfirmasi dan kembali ke daftar. Uji dua profil bernama sama, satu profil di dua grup, pengulangan dari dua tab dan pemindaian dari perangkat. [Matriks penerimaan](bor-pertemuan-qr.md).

## 15 Desember 2026 · Pendaftaran Anak

Pada Chromium lokal, akun BPE membuka `/admin/pendaftaran/[id]` di desktop, memilih pewawancara lalu melanjutkan keputusan dan pembuatan daftar ulang pada lebar 390 piksel. Panel keluarga lama mengunci keluarga, menampilkan anak dan grup Balita, serta menyembunyikan perbaikan akses orang tua. Pemeriksaan pada lebar 360 piksel mencakup portal pengaju dan pasangan. Uji `test:sk:activation-ui` mencakup `/admin/daftar-ulang` dan peninjauan pilihan per profil. Perangkat fisik, WhatsApp, jaringan eksternal dan UAT yayasan belum diuji.
