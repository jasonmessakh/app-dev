# Inventaris halaman dan sitemap

CONFIRMED berdasarkan konvensi Next.js App Router, layout dan isi berkas `page.tsx`. Rute parameter dihitung sekali per pola. Tabel menggambarkan implementasi sumber. Hasil navigasi pada browser memerlukan pengujian tersendiri.

Untuk menilai tampilan rute Admin pada daftar ini, ikuti [pedoman UI/UX Admin](Pedoman_UI_UX_Admin.md) dan [catatan pengujian](../qa/implementasi-pedoman-admin.md).

## Halaman

| URL | Tampilan | Fungsi | Sumber di bawah `src/app/` |
|---|---|---|---|
| `/` | Keluarga | Beranda keluarga dengan tombol Visi Misi, Bantuan dan Masuk. | `(user)/page.tsx` |
| `/admin` | Internal | Dashboard Pendaftaran SK, hitungan tahapan, status, jadwal dan ringkasan data. | `admin/page.tsx` |
| `/admin/absensi` | Internal | Sesi pertemuan calon SK, buat jadwal, lihat ringkasan hadir dan ekspor CSV. | `admin/absensi/page.tsx` |
| `/admin/absensi/[id]` | Internal | Checklist kehadiran pasangan terpilih menurut SK, simpan rekaman atau hapus sesi. | `admin/absensi/[id]/page.tsx` |
| `/admin/absensi-anggota` | Admin BPE, Super Admin | Rekap absensi anggota per grup dan semester serta ekspor Excel. | `admin/absensi-anggota/page.tsx` |
| `/admin/akun` | Internal | Daftar akun dengan filter satu peran efektif, pengelolaan akses dan navigasi ke data pegawai sesuai izin. | `admin/akun/page.tsx` |
| `/admin/akun/[id]/pegawai` | Internal | Editor kepegawaian yang memakai layanan administrasi HR, termasuk identitas, penugasan, atasan dan departemen. | `admin/akun/[id]/pegawai/page.tsx` |
| `/admin/daftar-ulang` | Internal | Status keluarga diterima, peninjauan dan aktivasi per keluarga yang sudah mengisi formulir, hasil aktivasi dan tautan ke detail pendaftaran. | `admin/daftar-ulang/page.tsx` |
| `/admin/home` | Desktop | Pemilih modul SK, ruang HRD, kalender dan pengaturan sesuai izin. | `admin/home/page.tsx` |
| `/admin/keluarga` | Super Admin | Pencarian nama keluarga dan jumlah anggota, 20 keluarga per halaman. | `admin/keluarga/page.tsx` |
| `/admin/keluarga/[familyId]` | Super Admin | Alamat, tanggal pernikahan, nama, peran dan tanggal lahir anggota keluarga. | `admin/keluarga/[familyId]/page.tsx` |
| `/admin/keluarga/[familyId]/anggota/[profileId]` | Super Admin | Seluruh 37 kolom profil dan status pada grup yang diikuti. | `admin/keluarga/[familyId]/anggota/[profileId]/page.tsx` |
| `/admin/maintenance` | Internal | Status fitur yang sedang disiapkan. Kembali ke pemilih modul. | `admin/maintenance/page.tsx` |
| `/admin/pengaturan` | Super Admin | Atur alasan ketidakhadiran anggota dan templat pesan WhatsApp pendaftaran. | `admin/pengaturan/page.tsx` |
| `/admin/pendaftaran` | Internal | Daftar pendaftar, akses detail dan ekspor data. | `admin/pendaftaran/page.tsx` |
| `/admin/pendaftaran/[id]` | Internal | Ringkasan pasangan, anak, isian orang tua/referensi, tindak lanjut, wawancara, status dan daftar ulang. | `admin/pendaftaran/[id]/page.tsx` |
| `/admin/persembahan` | Internal | Komitmen persembahan anak dan pemeliharaan data oleh petugas. | `admin/persembahan/page.tsx` |
| `/admin/setting` | Internal | Pilihan menurut kategori untuk formulir. Edit label, aktif, tambah atau hapus. | `admin/setting/page.tsx` |
| `/admin/setting/form` | Internal | Daftar formulir dan akses penyusun versi. | `admin/setting/form/page.tsx` |
| `/admin/setting/form/[code]` | Internal | Versi aktif dan draf, penyuntingan pertanyaan, publikasi atau penghapusan draf. Mutasi dijaga terpisah. | `admin/setting/form/[code]/page.tsx` |
| `/admin/wawancara`, `/admin/wawancara/[id]` | Desktop | Super Admin melihat semua penugasan dan dapat menyimpan catatan. | `admin/wawancara/page.tsx`, `admin/wawancara/[id]/page.tsx` |
| `/admin/visi-misi` | Internal | Respons Visi Misi dan tautan WhatsApp untuk tindak lanjut pendaftaran. | `admin/visi-misi/page.tsx` |
| `/bantuan` | Keluarga | FAQ pemasangan, draf dan tautan formulir dalam panel buka-tutup. | `(user)/bantuan/page.tsx` |
| `/daftar-ulang/[token]` | Keluarga | Biodata ayah, ibu dan maksimal empat anak. Keluarga memilih satu atau beberapa grup aktif sesuai kategori orang tua atau anak pada setiap biodata. Setelah aktivasi, tampilkan status selesai. | `(user)/daftar-ulang/[token]/page.tsx` |
| `/hr` | Internal | Ringkasan Cuti, Sakit, dan Izin dengan rincian saldo, riwayat pribadi, statistik tahunan dan pemberitahuan. Tombol mengikuti izin pemohon dan pemeriksa. | `hr/(portal)/page.tsx` |
| `/hr/admin` | Internal | Alihkan ke /hr/admin/policy. | `hr/admin/page.tsx` |
| `/hr/admin/[section]` | Internal | policy, calendar, mandatory, types dan audit menampilkan layar masing-masing. accounts mengarah ke /admin/akun. Nilai lain menghasilkan 404. | `hr/admin/[section]/page.tsx` |
| `/hr/approval` | Internal | Antrean HP untuk Atasan 1 atau HRD dengan daftar sesuai kewenangan per permohonan. | `hr/(portal)/approval/page.tsx` |
| `/hr/hrd` | Kompatibilitas | Alihkan ke ruang desktop Admin HRD. | `hr/(portal)/hrd/page.tsx` |
| `/hr/new` | Internal | Ajukan permohonan, pratinjau perhitungan, unggah bukti bila diperlukan lalu kirim. | `hr/(portal)/new/page.tsx` |
| `/hr/requests` | Internal | Riwayat pribadi dengan pergantian halaman dan tautan ke rincian. | `hr/(portal)/requests/page.tsx` |
| `/hr/requests/[id]` | Internal | Detail terbatas cakupan aktor. Hari yang dihitung, keputusan, bukti dan tindakan menurut status. | `hr/(portal)/requests/[id]/page.tsx` |
| `/isi/[token]` | Keluarga | Formulir pribadi untuk orang tua atau referensi menurut pemilik token. Tampilkan pesan selesai bila sudah diisi. | `(user)/isi/[token]/page.tsx` |
| `/login` | Kompatibilitas | Pintu lama. Pilihan beranda bawaan mengikuti kewenangan portal. | `(staff)/login/page.tsx` |
| `/password` | Menurut akun | Kata sandi lama dan baru, minimal 12 karakter untuk yang baru. Setelah sukses, masuk ulang. | `password/page.tsx` |
| `/pendaftaran` | Keluarga | Pendaftaran SK. Parameter vm memuat data Visi Misi jika cocok. Tautan lama dengan parameter isian tetap dibaca. | `(user)/pendaftaran/page.tsx` |
| `/portal` | Mobile | Beranda dengan Agenda Berikutnya, pintasan Member dan Staf, serta tugas aktif sesuai akun. | `portal/page.tsx` |
| `/portal/absensi-anggota` | Pengurus di HP | Pilih grup yang dikelola, mulai sesi dan buka sesi sebelumnya. | `portal/absensi-anggota/page.tsx` |
| `/portal/absensi-anggota/[id]` | Pengurus di HP | Catat kehadiran per peserta atau lihat ringkasan sesi. Akses diperiksa terhadap penugasan pengurus pada grup sesi. | `portal/absensi-anggota/[id]/page.tsx` |
| `/staf` | Kompatibilitas | Alihkan ke Home, pertahankan pemberitahuan akses/kelengkapan data pegawai. | `(staff)/staf/page.tsx` |
| `/staf/maintenance` | Internal | Layar status modul dari parameter f serta tautan kembali. Ada guard tambahan di halaman. | `(staff)/staf/maintenance/page.tsx` |
| `/terima-kasih` | Keluarga | Konfirmasi menurut parameter f setelah pengiriman. Tautan kembali ke beranda. | `(user)/terima-kasih/page.tsx` |
| `/visi-misi` | Keluarga | Formulir pendaftaran pertemuan Visi Misi dengan formulir versi aktif atau definisi cadangan. | `(user)/visi-misi/page.tsx` |
| `/wawancara` | Internal | Daftar dan catatan penugasan milik pewawancara di HP. Tampilan semua penugasan untuk Super Admin ada di ruang desktop. | `(staff)/wawancara/page.tsx` |
| `/wawancara/[id]` | Internal | Ringkasan pendaftaran, jawaban, dan isian catatan wawancara untuk jadwal yang dapat diakses. | `(staff)/wawancara/[id]/page.tsx` |
| `/masuk/member`, `/masuk/staff`, `/masuk/admin` | Menurut pintu | Login dengan identitas yang sama. Pintu Admin memerlukan kewenangan desktop. | `masuk/[portal]/page.tsx` |
| `/profil` | Mobile | Biodata dan foto pribadi, formulir edit, informasi administrasi, ganti sandi dan keluar. | `profil/page.tsx` |
| `/kalender` | Mobile | Agenda pribadi, penugasan dan tim menurut hak pengguna. | `kalender/page.tsx` |
| `/admin/kalender` | Desktop | Jadwal SK atau HR sesuai kewenangan, seluruh cabang untuk BPE. | `admin/kalender/page.tsx` |
| `/staf/absensi`, `/staf/absensi/[id]` | Mobile | Daftar sesi calon SK dan pencatatan kehadiran dari HP bagi BPE. | `(staff)/staf/absensi/page.tsx`, `(staff)/staf/absensi/[id]/page.tsx` |
| `/admin/hrd`, `/admin/hrd/requests/[id]` | Desktop | Rekap bulanan per departemen dengan filter tahun dan kategori, ekspor Excel satu lembar, antrean dan rincian permohonan. | `admin/hrd/page.tsx`, `admin/hrd/requests/[id]/page.tsx` |

## Tata letak dan handler

| Berkas relatif terhadap `src/app/` | Tanggung jawab |
|---|---|
| `layout.tsx` | Dokumen lang=id, metadata, viewport, CSS dan pendaftaran service worker. |
| `(user)/layout.tsx` | Arahkan sesi aktif ke beranda peran atau ganti sandi. Tambahkan BrandShell dan BottomNav untuk tamu. |
| `(staff)/login/layout.tsx` | BrandShell untuk formulir login. |
| `(staff)/staf/layout.tsx` | MobileShell untuk layanan Staff di HP. |
| `(staff)/wawancara/layout.tsx` | MobileShell untuk layanan pewawancara. Guard peran/objek ada di halaman dan aksi. |
| `admin/layout.tsx` | requireAdminPortal, lalu StaffShell desktop. Periksa setiap halaman untuk kewenangan SK, HRD atau Super Admin yang diperlukan. |
| `hr/layout.tsx` | Metadata HR dan meneruskan children. |
| `hr/(portal)/layout.tsx` | pageUser() dan MobileShell untuk layanan operasional. |
| `hr/admin/layout.tsx` | pageUser("SUPERADMIN") lalu StaffShell. |

Dua handler unduhan berada di `admin/export/route.ts` dan `admin/absensi/export/route.ts`. Keduanya melayani GET CSV. Laporan HR menyusun unduhan Excel di browser. Lampiran HR diambil dengan Server Action. Berkas `public/offline.html` merupakan cadangan navigasi PWA.

## Halaman Manajemen Grup

| Rute | Fungsi | Sumber di bawah `src/app/` |
|---|---|---|
| `/admin/group` | Daftar grup, pencarian profil, filter tipe, status dan grup aktif tanpa pengurus. | `admin/group/page.tsx` |
| `/admin/group/tipe` | Daftar tipe dan jumlah grup. Super Admin dapat mengelola status serta nama tipe. | `admin/group/tipe/page.tsx` |
| `/admin/group/[id]` | Daftar anggota, pengurus, riwayat dan tindakan sesuai peran. | `admin/group/[id]/page.tsx` |
| `/admin/group/profil/[id]` | Keanggotaan dan penugasan pada grup yang terhubung ke satu profil. | `admin/group/profil/[id]/page.tsx` |

## Persetujuan, riwayat penugasan dan rincian koreksi izin

Atasan 1 membuka **Persetujuan tim → Riwayat penugasan saya** di portal Staff untuk menemukan permohonan yang telah disetujui. Detail memperlihatkan pilihan **Koreksi permohonan** sesuai kewenangan dan status pengajuan. Formulir memuat jenis tujuan, durasi, alasan, serta pratinjau dampak terhadap saldo dan potongan. Setelah disimpan, label **Dikoreksi oleh Atasan 1** dan riwayat tampil di detail bagi pengguna yang berhak melihat permohonan. [Cara memakai fitur dan membaca rekap](../qa/koreksi-izin-atasan.md).

## Kebijakan dan pencatatan kehadiran SK

| Halaman | Tugas pengguna |
|---|---|
| `/admin/group/tipe` | Melihat katalog tipe. Super Admin dapat mengubah pengaturan peserta dan bagian laporan pada setiap tipe, termasuk Balita, Anak Kecil dan Anak Besar. Sesi baru mengikuti pengaturan yang tersimpan. |
| `/admin/group/tipe/rekonsiliasi` | Super Admin memeriksa dampak pada penugasan pendamping lama lalu mengonfirmasi perubahan. |
| `/portal/absensi-anggota/[id]` | Pengurus membaca susunan sesi. Pada Balita, ia mencatat anak dan orang tua secara independen, serta satu tamu per anak bila memenuhi syarat. |
| `/admin/absensi-anggota` | BPE atau Super Admin memilih grup dan semester, membaca bagian anak, guru, pendamping atau peserta historis sesuai data, lalu mengekspor Excel. |

Di `/admin/group/[id]`, saat mengganti tipe grup, periksa keterangan dampak terhadap sesi berikutnya. Tipe tujuan dapat memiliki pengaturan yang berbeda dari pengaturan awal yayasan.

Konteks **Kelas anak dengan pendamping keluarga** tersedia bersama pilihan **Anak saja**, **Anak dan guru dalam satu laporan**, atau **Anak dan guru dalam laporan terpisah**. Sebelum membuka sesi, periksa kedua pilihan. Pada sesi gabungan, laporan semester dan Excel memakai nama bagian **Anak dan Guru**.

## Halaman BOR, pertemuan dan pemindaian

| Rute | Tugas dan pembaca |
|---|---|
| `/admin/bor` | Super Admin memilih relasi profil–grup dan menugaskan petugas suatu kelas. |
| `/portal/bor` | Petugas kelas mengakses BOR yang ditugaskan dan mengisi kehadiran menurut baris orang dan grup. |
| `/admin/pertemuan` | Super Admin meninjau salah pertemuan dan membatalkan dengan alasan. |
| `/admin/pertemuan/qr`, `/admin/pertemuan/qr/[id]` | Super Admin menetapkan pertemuan massal, memeriksa sasaran, jam WIB dan QR. |
| `/portal/scan-qr` | Peserta membuka pemindai dari tengah navigasi bawah HP. |
| `/portal/pengumuman` | Daftar pengumuman dalam cakupan akun portal. |

Rincian kelas Admin dan portal dapat diakses melalui `/admin/bor/[id]` dan `/portal/bor/[id]`. Pada `/portal/bor/sesi/[id]` petugas melihat baris terpisah bagi setiap orang dan grup asal yang dipilih untuk pertemuan itu. Pengumuman memeriksa identitas profil dan menampilkan paling banyak 20 pesan per halaman.

## Pendaftaran Anak di HP

`/portal/pendaftaran-anak` terbuka bagi orang tua Member terverifikasi. Beranda menempatkannya di bagian Member sebelum Parent Control. Kartu periode memuat nama setiap anak terpilih dan statusnya. Tautan lanjut hanya untuk pengaju. `mulai` memilih periode, `daftar` menunjuk Visi Misi, `ulang` menunjuk pendaftaran dan `individu` menunjuk undangan pribadi yang diverifikasi saat dibuka.

Keluarga baru memilih kedua orang tua atau satu orang tua di halaman publik. Hanya grup SK Anak Balita ditawarkan untuk anak. BPE memeriksa keluarga lama tanpa mengganti tautan keluarga. [Skenario verifikasi](../qa/tahap-0.md).
