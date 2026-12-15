# Manajemen Grup dan keanggotaan SK

Buka **Manajemen Grup** dari pemilih modul Admin. Admin BPE dan Super Admin menggunakan profil individu yang sudah terdaftar, termasuk anak yang ditempatkan melalui aktivasi keluarga. Gunakan nama keluarga untuk memeriksa kecocokan profil sebelum menyimpan.

| Tindakan | Admin BPE | Super Admin |
|---|---|---|
| Melihat grup, tipe, anggota, pengurus dan riwayat perubahan | Ya | Ya |
| Menambah, memindahkan, mengaktifkan atau mengubah status anggota | Ya, selama penugasan pengurus terjaga | Ya |
| Menunjuk atau melepas pengurus per grup | Tidak | Ya |
| Membuat, mengubah, mengarsipkan dan mengaktifkan kembali grup | Tidak | Ya |
| Membuat, mengubah nama, menonaktifkan dan mengaktifkan kembali tipe | Tidak | Ya |

## Cara kerja admin

1. Cari grup dari daftar. Periksa tipe, status, jumlah anggota aktif dan jumlah pengurus aktif. Grup aktif tanpa pengurus memerlukan penunjukan sebelum pengurus dapat membuka absensi.
2. Untuk menambah anggota, pilih profil orang yang benar dan periksa grup tujuan. Satu profil boleh terdaftar di beberapa grup. Status berlaku pada hubungan profil dengan grup yang dipilih.
3. Untuk perpindahan, periksa grup asal dan tujuan serta status penugasan orang tersebut. Pemindahan mencatat perubahan kedua grup dalam satu transaksi. Jika tujuan sudah memiliki relasi untuk profil tersebut, sistem memakai relasi yang ada.
4. Jika anggota juga pengurus, Admin BPE mempertahankan penugasannya di grup asal. Super Admin dapat mengakhiri penugasan tersebut. Penugasan di grup tujuan memerlukan keputusan tersendiri. Jika melepas pengurus aktif terakhir, Super Admin mengonfirmasi tindakan. Grup aktif tanpa pengurus dapat ditemukan kembali dalam daftar.
5. Untuk mengubah struktur, buka grup atau tipe yang bersangkutan sebagai Super Admin. Pengarsipan grup menghentikan penggunaannya untuk sesi baru. Menonaktifkan tipe menghentikan pemilihannya untuk grup baru. Grup aktif yang sudah memakai tipe itu tetap dapat beroperasi.
6. Periksa riwayat grup setelah menyimpan. Tab Riwayat menampilkan waktu WIB, petugas, profil, tindakan dan alasan bila tersedia. Perubahan keanggotaan memengaruhi daftar peserta untuk sesi berikutnya. Sesi yang sudah dibuka menyimpan daftar peserta semula, termasuk untuk laporan semester.

## Penempatan melalui aktivasi keluarga

Setiap orang tua dan anak yang dicantumkan memilih minimal satu grup aktif. Jenis grup mengelompokkan daftar pilihan. Saat BPE mengaktifkan keluarga, layanan menambahkan pilihan pada profil individu terkait. Ketentuan ini berlaku juga bagi profil lama yang cocok. Untuk relasi Aktif yang sudah ada, aktivasi menetapkan isAnggota dan mempertahankan isPengurus serta isPendamping. Konflik dengan status keanggotaan lain menghentikan transaksi untuk pemeriksaan petugas.
## Impor master yayasan

Pada basis data tujuan yang sudah dimigrasi dengan `npm run db:deploy`, gunakan Node 24 dari direktori proyek.

```sh
npm run db:import:groups -- --check
npm run db:import:groups
```

Pada instalasi Compose, jalankan kedua perintah npm melalui layanan `migrate` yang memuat source rilis ini. Mode `--check` menyimulasikan impor lalu melakukan rollback. Periksa ringkasan dan selisih UUID sebelum menjalankan impor permanen. Impor memproses tipe sebelum grup dalam satu transaksi. Data master hasil penyesuaian ada di `data/import/sk-group-master.json`.

| Sumber | Penyesuaian |
|---|---|
| 31 tipe | Pertahankan UUID dan urutan sumber. Bersihkan tautan induk yang menunjuk ke dirinya sendiri pada Yayasan Eunike. Nilai kosong pada `isParent` tetap kosong. |
| 114 grup | Pertahankan UUID dan `groupSorting`. Konversi waktu milidetik ke UTC, rapikan spasi pada delapan nama KBK dan simpan URL foto grup dari metadata gambar. 96 grup aktif dan 18 nilai `isActive` kosong menjadi nonaktif. |
| SK Guru-Online | Gunakan tipe yang sudah ada, **SK Guru**. Grup tetap aktif untuk guru dan dikeluarkan dari pilihan anak. |

Impor mencocokkan UUID dan memasukkan baris yang belum tersedia. Koreksi terhadap data yang sudah ada dibatasi pada nilai lama yang dikenali. Setelah Super Admin menyunting grup melalui modul ini, impor mempertahankan nama dan tipe yang dipilih. Impor juga menghormati keputusan pengarsipan atau pengaktifan kembali yang tercatat. Perbedaan dengan katalog dilaporkan untuk pemeriksaan. Untuk baris sumber yang UUID-nya belum terpasang, benturan nama tipe atau nama grup dalam tipe yang sama menghentikan transaksi. Periksa kedua UUID yang dilaporkan sebelum mengulang impor.

## Pilihan pada formulir

| Biodata | Urutan tipe dan jumlah grup aktif dalam paket | Total |
|---|---|---:|
| Setiap orang tua keluarga baru | KTB Kelompok (23), KBK 1 (2), KBK 2 (7), SK Turra Orangtua (4) | 36 |
| Setiap anak yang didaftarkan | SK Anak Balita (7) | 7 |

SK Anak Kecil dan SK Anak Besar tetap tersedia untuk perpindahan setelah pendaftaran. [Tahap 0](../qa/tahap-0.md) mempertahankan grup pribadi orang tua keluarga lama. Aturan pendamping efektif tetap berasal dari pengaturan admin. Saat anak terakhir keluar, hanya penanda pendamping otomatis yang tidak diperlukan lagi yang dilepas. Riwayat sesi sebelumnya tetap utuh.

Kelayakan ditentukan dari UUID tipe dan penanda aktif grup. KTB Pengajaran, KTB Parenting, tipe guru dan tipe internal tetap tercatat di master. Form keluarga hanya menawarkan tipe yang tercantum pada tabel di atas. Angka tersebut berlaku untuk master kiriman ini. Di dalam setiap tipe, grup dengan `groupSorting` positif diurutkan menaik, diikuti grup tanpa urutan positif. Nilai yang sama diurutkan menurut nama dan kemudian UUID.

## Status per profil dan grup

| Status | Makna |
|---|---|
| Aktif | Orang sedang mengikuti grup. Aktivasi baru mencatat status ini. |
| Cuti | Orang berhenti sementara dari kegiatan grup tersebut. |
| Lulus | Orang menyelesaikan kelas atau program grup tersebut. |
| Nonaktif | Keanggotaan berakhir atau dihentikan. |

Keempat nilai berlaku pada `profile_group.status`. Status global akun, status operasional grup dan status permohonan cuti pegawai tetap mengikuti modul masing-masing. Keanggotaan Cuti, Lulus atau Nonaktif memerlukan keputusan petugas sebelum kelanjutan proses. [Migrasi status lama](../database/migrations.md).

## Skenario penerimaan

- Gunakan pilihan berbeda untuk dua orang tua dan dua anak. Setelah aktivasi, cocokkan setiap ID profil dan himpunan ID grup dengan pilihan pada biodatanya. Ulangi pada keluarga lama yang memiliki seorang anak terdaftar dan penugasan pengurus atau pendamping.
- Jalankan skenario lintas peran pada [matriks UAT](../dokumentasi-yayasan/06_Matriks_UAT.xlsx). Catat identitas skenario, hasil aktual dan bukti dari data sintetis.

## Hasil verifikasi rilis 2 Desember 2026

| Pemeriksaan pada PostgreSQL 17.10 | Hasil |
|---|---|
| Simulasi, impor dan pengulangan | Simulasi menampilkan 31 tipe dan 114 grup baru lalu melakukan rollback. Impor memasang 145 UUID yang diperiksa terhadap kedua CSV. Pengulangan menghasilkan 0 tipe dan 0 grup baru. Jumlah akhir 96 grup aktif dan 18 nonaktif. |
| Formulir dan aktivasi | Pada master kiriman tersedia 36 pilihan orang tua dan 38 pilihan anak. SK Guru-Online berada di luar kedua daftar. Satu uji Chromium 158 pada layar 390 × 844 lulus, termasuk penolakan saat tipe berubah setelah formulir dibuka serta pemeriksaan pasangan profil–grup sesudah aktivasi. |
| Peralihan status lama | Pada 11 relasi sintetis, nilai NULL dan status tak dikenali menghentikan migrasi dengan ID dan nilai awal tetap utuh. Sesudah koreksi fixture dan dua permintaan migrasi bersamaan, jurnal memuat satu entri 0002. Keempat status dihasilkan dan database menolak penulisan Approved, NULL serta status di luar aturan. |
| Regresi | `check:local` dan `check:docs` terhadap ZIP rilis sebelumnya lulus. Suite impor, 17 uji integrasi HR, dan 5 uji integrasi SK lulus. |

## Sumber implementasi

- `data/import/sk-group-master.json`, `scripts/import-groups.ts` dan `src/db/import-group-master.ts`
- `src/lib/sk-groups.ts` dan `drizzle/0002_profile_group_status.sql`

- `src/lib/sk-activation.ts`
- `src/db/schema.ts`
- `src/app/(user)/daftar-ulang/[token]/page.tsx`
- `src/app/admin/daftar-ulang/activation-panel.tsx`
- `src/app/admin/home/page.tsx`
- `src/lib/member-provisioning.ts`

## Rute dan pemeliharaan katalog

- `/admin/group` menyediakan pencarian dan filter. Gunakan **Cari profil** untuk membuka semua penempatan seseorang, termasuk saat orang itu mengurus grup asal.
- `/admin/group/[id]` memuat tab Anggota, Pengurus dan Riwayat. `/admin/group/profil/[id]` menampilkan keanggotaan satu orang. `/admin/group/tipe` memuat jenis grup.
- `src/group-management/queries.ts` membaca daftar, profil dan riwayat. `src/group-management/service.ts` memproses perubahan. Migrasi `0004_group_management.sql` menambahkan `group_history` dan `group_type.is_active`. Impor ulang master menghormati perubahan admin yang tercatat pada nama, tipe atau status terkait.

## Sebelum mengubah status katalog

| Tindakan | Dampak operasional | Dampak pada riwayat |
|---|---|---|
| Arsipkan grup | Grup berhenti menerima sesi baru dan penempatan baru. Pengurus tidak lagi dapat membuka sesi grup itu melalui portal pengurus selama pengarsipan. Super Admin dapat mengaktifkan grup kembali. | ID, relasi profil, status keanggotaan, histori serta peserta dan hasil presensi tersimpan. Admin BPE dan Super Admin dapat membaca laporan semester yang sudah memiliki sesi. Nama grup pada pemilih laporan berasal dari master saat laporan dibuka. |
| Nonaktifkan tipe | Tipe keluar dari pilihan untuk grup baru dan perubahan ke tipe tersebut. Grup lama boleh mempertahankan tipe asal. Periksa jumlah dan daftar grup yang memakainya, termasuk grup arsip. | Grup tetap menunjuk ke tipe yang sama. Grup aktif masih dapat membuka sesi. Penonaktifan tidak memindahkan grup atau menulis ulang status anggotanya. |

Pada kedua tindakan, status dapat dipulihkan. Tidak ada operasi hapus fisik dalam alur katalog Admin. Uji dengan data yang sudah memiliki anggota, sesi dan riwayat. Bandingkan ID, jumlah relasi, hasil laporan dan riwayat sebelum serta sesudah perubahan.


## Mengurutkan data Grup di portal Admin

Klik judul kolom data pada daftar grup, tipe, anggota, pengurus, riwayat atau keanggotaan profil. Klik lagi untuk membalik urutan. Kolom jumlah menggunakan nilai angka, sedangkan waktu riwayat menggunakan waktu kejadian. Saat riwayat pertama dibuka, perubahan terbaru tampil lebih dahulu. Filter pencarian dan tab aktif ikut tersimpan di URL saat urutan diubah.

Pada hasil **Cari profil** atau pencarian calon anggota dan pengurus, buka **Urutkan** untuk memilih Nama atau Keluarga. Pencarian mengurutkan semua profil yang cocok sebelum mengambil 50 hasil teratas. Pengurutan cari profil dapat dipilih terpisah dari urutan daftar grup atau anggota di halaman yang sama. Skenario regresinya ada di `tests/sk/group-management.integration.ts`.

## Keluarga dan pengurus latihan

Fixture demo merujuk lima grup aktif dari master yang diimpor. Sepuluh keluarga simulasi masing-masing mempunyai dua orang tua dengan akses Member dan satu profil anak. Lima orang tua mengurus grup. Lima belas orang tua lainnya dan sepuluh anak menjadi peserta absensi. Anak dihubungkan ke keluarga dan sesi melalui profil. Untuk menguji akses, gunakan akun pengurus dan akun anggota biasa pada grup yang sama. Lihat [absensi anggota](absensi-anggota.md).

## Tampilan Admin, Desember 2026

Nama grup dan nama profil memakai pola tautan seperti Direktori Keluarga. Dari daftar tipe, jumlah grup yang terkait membuka daftar penggunaan. Di detail grup, **Kelola** menunjuk baris yang dipilih. Tindakan terapkan dan reset filter tampil terpisah dari tindakan pengelolaan. Lihat [pedoman interaksi](../ui-ux/Pedoman_UI_UX_Admin.md).

## Mengatur absensi menurut tipe grup

Super Admin membuka **Manajemen Grup → Tipe**. Periksa kolom **Aturan absensi**. Untuk setiap tipe, termasuk SK Balita, SK Anak Kecil dan SK Anak Besar, pilih **Kelola tipe**, tentukan **Jenis peserta** serta **Peserta yang diabsen dan dilaporkan**, lalu pilih **Simpan aturan absensi**. UUID tipe menentukan **pengaturan awal**, termasuk setelah nama tipe berubah. Setelah Super Admin menyimpan pengaturan, sistem memakai konfigurasi tersimpan pada UUID tersebut. Pada pengaturan awal, tipe Balita menggunakan keluarga dan bagian Guru. Tipe Anak Kecil dan Anak Besar menggunakan Anak dan Guru tanpa pendamping. KBK, KTB Kelompok dan grup orang tua Turra menggabungkan anggota dan pengurus aktif sebagai orang unik secara bawaan. Untuk tipe lain periksa opsi yang ditampilkan sebelum mengubahnya. Pengurus yang juga anggota menggunakan satu kehadiran per sesi. Perubahan kebijakan berlaku sejak **pembukaan sesi berikutnya**. Untuk kenaikan kelas, buka grup, periksa keterangan perubahan tipe, lalu pilih tipe tujuan. Sesi berikutnya memakai pengaturan efektif tipe tujuan, termasuk penyesuaian Super Admin. Sesi pertama dan kedua dalam semester yang sama dapat memakai aturan berbeda.

Pengaturan **Jenis peserta** menentukan konteks keluarga. Pengaturan **Peserta yang diabsen dan dilaporkan** menentukan keikutsertaan dan penyajian guru. Keduanya dapat dipilih secara independen. Misalnya, pertahankan **Kelas anak dengan pendamping keluarga** lalu pilih **Anak dan guru dalam satu laporan** untuk satu matriks gabungan, atau **Anak saja** untuk kelas tanpa guru dalam angka semester. Kedua pilihan tetap memungkinkan pengurus mencatat orang tua dan satu tamu menurut syarat sesi. Pada pengaturan awal kelas SK, laporan anak dan guru terpisah.

Dari **Rekonsiliasi pendamping**, Super Admin memilih grup, menekan **Lihat pratinjau**, memeriksa baris anak dan orang tua, mencentang konfirmasi, lalu memilih **Terapkan pendamping terverifikasi**. Pratinjau yang telah kedaluwarsa harus dimuat kembali. Periksa ID keluarga dan hubungan orang tua–anak bila identitas belum pasti. Saudara yang masih menjadi anggota aktif grup mempertahankan penugasan otomatis orang tuanya. Ketika anak terakhir keluar, penugasan otomatis berakhir tanpa mencabut keanggotaan, penugasan pengurus, atau pendamping manual yang dimiliki secara terpisah. Sesi yang telah terbuka menyimpan susunan keluarga pada saat dibuka. [SOP pencatatan dan laporan](absensi-anggota.md).

Pratinjau hanya menawarkan grup aktif yang memakai absensi keluarga. Keluarga perlu memiliki daftar ulang berstatus **aktif**. Baris dengan status **Periksa aktivasi keluarga**, **Periksa relasi anak dan orang tua**, atau status keanggotaan selain Aktif memerlukan pemeriksaan petugas. Penugasan manual yang sudah ada ditampilkan tersendiri. Jika penugasan hendak ditambah, server membandingkan ulang keadaan keluarga, tipe, profil dan grup dengan pratinjau sebelum melakukan perubahan dan mencatatnya di histori grup.

Untuk audit source, aturan katalog ada di `src/group-management/service.ts` dan `queries.ts`. Identitas keluarga dipilih oleh `familyRosterCtes` di `src/group-management/family-roster.ts`. `previewCompanions`, `applyCompanions` dan `cleanupAutoCompanions` berada di `src/group-management/companions.ts`.

## Penempatan KTB Kelompok

Satu profil dapat menjadi anggota aktif, pengurus aktif, atau keduanya pada **satu** grup aktif bertipe KTB Kelompok. Aturan mengikuti UUID tipe. Relasi pendamping saja, relasi berstatus selain Aktif, atau grup arsip tidak memakai slot ini. Sebelum menambah atau mengaktifkan penempatan, periksa grup asal profil, termasuk perannya sebagai pengurus. Bila akan pindah, pastikan penugasan pengurus lama diselesaikan oleh petugas berwenang. Mengaktifkan kembali grup atau mengubah tipenya menjadi KTB Kelompok juga dapat mempertemukan dua penempatan aktif dan harus diperiksa.

Keanggotaan kelas BOR memilih relasi grup yang telah ada. Memilih seseorang dari satu grup untuk BOR tidak memindahkan atau menggabungkan keanggotaan grup lain. [Kelas lintas grup](event-bor.md).
