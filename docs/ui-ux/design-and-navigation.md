# Desain dan navigasi Eunike

Untuk semua ukuran layar administrasi, gunakan [Pedoman UI/UX Admin Eunike](Pedoman_UI_UX_Admin.md) sebagai acuan implementasi, termasuk pintu masuk Admin, panel rincian dan Pengaturan Cuti. Tautan nama, Detail, dan judul kolom menggunakan hover dan fokus dalam pedoman. Pada rekap bulanan HRD, hanya Nama karyawan yang dapat diurutkan, di dalam setiap departemen.

| Jalur | Tampilan dan navigasi |
|---|---|
| Pendaftaran publik | BrandShell dengan logo Eunike. Navigasi bawah Form dan Bantuan mempertahankan tautan ke formulir aktif. |
| Layanan Member dan Staff | Beranda bersama melalui dua URL login. Kotak layanan yang diizinkan tersusun Member lalu Staf. Navigasi bawah HP berurutan **Home**, **Kalender**, **Scan QR**, **Pengumuman**, **Profil**. Pemindai di tengah membuka pencatatan diri peserta. Profil memuat akses ganti sandi. |
| Admin desktop | StaffShell mempertahankan sidebar dan navigasi per modul. Ruang SK untuk BPE, analisis HR untuk HRD, serta akun dan konfigurasi bagi Super Admin. Kalender desktop memiliki lingkup yang ditentukan di server. |

Untuk formulir publik, Member dan Staff, gunakan [Brand Guidelines Yayasan Eunike](../brand/Brand.pdf). Logo terdapat pada halaman 6–7, palet pada halaman 9, huruf Baloo untuk judul dan Quicksand untuk isi pada halaman 11–12. Logo horizontal tersedia di `public/brand/`. Ungu utama `#612E8F`, magenta `#DD188A`, serta warna permukaan peach, merah muda dan lavender mengikuti pedoman. Untuk halaman operasional Admin, pakai komponen desktop yang telah ada.

**Contoh penugasan rangkap.** Member yang menjadi pewawancara dan pegawai memperoleh layanan wawancara di bagian Member dan layanan kepegawaian di bagian Staff. BPE membuka **Absensi calon SK** dari bagian Member. Bagian Staf muncul hanya jika profil memiliki kode peran `karyawan`. Kedua pintu masuk HP menggunakan aturan yang sama. Lihat [panduan per peran](../CHECKPOINT_PORTAL_KALENDER.md), [sumber halaman](pages.md), dan [kontrak agenda](../calendar.md).

Di bagian Staf, kartu **Cuti** membuka `/hr`. Pemeriksa melihat angka di kartu hanya ketika ada tugas yang menunggu. Di halaman HR, urutannya ialah tautan Beranda, judul, rincian saldo buka-tutup, tombol pengajuan, persetujuan, riwayat pribadi, statistik dan pemberitahuan bila tersedia. Tombol pengajuan mengikuti peran Karyawan. Link persetujuan mengikuti peran pemeriksa. Beranda, Kalender dan Profil tersedia di bagian bawah, termasuk saat membuka daftar dan detail di HP.

## Pola interaksi dan pengujian manual

| Interaksi | Perilaku yang diimplementasikan | Langkah pemeriksaan pada data uji |
|---|---|---|
| Keputusan SK | Terima, Tolak, dan Reset memperbarui label status pada Ringkasan dan Keputusan. Status diterima membuka kartu Daftar Ulang. | Klik salah satu tombol, muat ulang detail, lalu cari pendaftaran yang sama pada filter status di daftar. [Panduan verifikasi](../modules/pendaftaran-sk.md#verifikasi-keputusan-bpe). |
| Form bertahap | `FormRenderer` mengecek validitas input pada bagian aktif, memfilter `showIf`, memakai `registrationSteps` untuk keputusan berhenti, menyimpan nilai nonberkas per kunci draf di `localStorage`, dan membersihkannya ketika ada `successPath`. | Isi bagian pertama, muat ulang, periksa nilai dan data awal dari VM. Coba tiga keputusan pada pendaftaran. Periksa pemilihan ulang berkas setelah reload dan posisi kesalahan yang dikirim server. |
| Bantuan dan tautan bertoken | `BottomNav` menyimpan href formulir termasuk query/token pada sesi tab. Halaman token keluarga mengenali status sudah diisi atau sudah aktif. | Gunakan token tes. Pindah ke Bantuan, lalu kembali. Pastikan kembali ke formulir yang sama dan token invalid menghasilkan halaman 404. |
| HR | `RequestForm` meminta preview sebelum submit. `ActionForm` menawarkan dua tahap pada operasi dengan flag preview. `Download` membuat Blob dari lampiran yang diizinkan server. | Ubah tanggal setelah preview, periksa hasil hitung terbaru, tombol saat sibuk serta hasil keputusan. Periksa unduhan sebagai aktor yang berwenang. |
| Responsif | `AdminMobileMenu` memakai key gabungan path dan query agar tertutup setelah berpindah. Tabel lebar dapat digulir di pembungkus. | Periksa lebar 360, 768 dan 1280 px, nama panjang, tabel detail, keyboard virtual, gulir mendatar dan navigasi keyboard. |
| Aksesibilitas | Label input, navigasi bernama, status tertentu dengan `role=status` dan tombol native tersedia pada beberapa tampilan. Cakupan berbeda per halaman. | Navigasi tanpa tetikus, periksa nama field dan pengumuman pesan kesalahan. Di formulir Buat sesi calon SK, periksa lima label isian sebelum dan sesudah mengisi nilai. Pada sesi terkait, periksa nama checkbox untuk masing-masing pasangan. |
| Mode offline | `SwRegister` hanya mendaftarkan worker saat produksi. Periksa daftar URL publik dan aset yang diperbolehkan pada worker aktif. Kalender dan data akun perlu sesi server. | Pada build produksi staging, buka halaman publik, putuskan jaringan, muat ulang lalu periksa halaman cadangan. Pengiriman form memerlukan jaringan. |

Status hasil uji visual, pembaca layar, pemasangan PWA dan alur end-to-end pada perangkat pengguna harus dicatat setelah pengujian langsung. Pemeriksaan sumber di atas menjelaskan mekanisme dan cakupan.

## Absensi anggota dan pengaturan modul

Portal pengurus menyediakan pencatatan per sesi. Di desktop, pilih Absensi Anggota SK untuk membuka laporan semester. Di halaman pemilih modul, menu Pengaturan aplikasi mengelompokkan Akun & Peran dan Pengaturan bagi Super Admin.

## Manajemen Grup

Dari pemilih modul Admin, BPE dan Super Admin dapat membuka daftar grup dan tipe. Gunakan detail grup untuk memeriksa keanggotaan, penugasan serta riwayat. Kontrol penugasan pengurus dan struktur grup tersedia bagi Super Admin. [Alur pengguna](../modules/group.md).

## Direktori keluarga dan daftar akun

Di pemilih modul Admin, direktori keluarga tersedia untuk Super Admin. Daftar menyediakan pencarian dan navigasi halaman. Detail keluarga mengarah ke profil dalam konteks keluarga tersebut. Tampilan kosong membedakan keluarga tanpa anggota, anggota tanpa grup, dan pencarian tanpa hasil. Pada Akun & Peran, gunakan filter untuk mencari akun dengan penugasan tertentu, lalu buka pengelolaan akun yang dipilih. [Alur keluarga](../modules/keluarga.md) · [Peran aplikasi](../modules/identitas.md).

## Beranda dan pengurutan Admin

Desain 03 diterapkan pada Beranda. Kalender dan Profil memakai navigasi bawah yang sama dengan penanda tab aktif. [Matriks pintasan serta aktor](../qa/portal-profil-direktori.md).

Daftar Admin memakai `src/lib/admin-sort.ts` dan kontrol di `src/components/admin-sort.tsx`. Deklarasikan kolom data dan tipe pengurutan, lalu tampilkan judul yang bisa diaktifkan dengan keyboard atau menu Urutkan untuk daftar kartu. Simpan filter di URL. Gunakan nama parameter terpisah untuk beberapa tabel pada satu halaman. Untuk kueri dengan LIMIT, tentukan kolom lewat daftar yang diizinkan, urutkan di server dengan kunci penentu urutan ketika nilai sama, lalu ambil bagian yang diminta. Pengurutan baris laporan mempertahankan susunan kolom tanggal serta hasil ekspor.

Pada aktivasi keluarga uji 09 dan 10, panel Admin menampilkan petunjuk sandi demo untuk alamat latihan setelah status aktif. Pintu Member serta kewajiban ganti sandi mengikuti alur akun. Lihat [panduan testing](../DEMO_TESTING_2027.md).

Pada formulir HR, tampilkan pilihan durasi sesuai jenis sebelum tanggal. Sehari penuh membuka tanggal mulai dan selesai. Setengah hari, 2 jam, dan 4 jam menampilkan satu tanggal. Rincian pengajuan perlu menunjukkan durasi aktual meskipun rekap menampilkan 1 dan saldo yang dipotong 0.

## Pelaporan admin

Daftar menampilkan 50 pendaftaran per halaman. Pilih status untuk kembali ke halaman pertama. Unduh CSV sesuai filter mencakup semua halaman pada status aktif. Untuk menyertakan Visi Misi yang belum memiliki pendaftaran, gunakan tautan rekap lengkap di bawah tabel. Pada rekap HRD, ringkasan mencantumkan tahun, departemen dan kategori yang berlaku untuk tabel serta ekspor Excel.

Pintasan **Kehadiran** membawa peserta ke pemindaian dan pengurus ke alur absensi sesuai tugasnya. Kelas BOR memiliki pintu untuk petugas kelas. Di HP, **Pengumuman** menampilkan pesan akun yang berhak dan mempertahankan pemisahan informasi HR.
