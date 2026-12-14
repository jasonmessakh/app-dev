# Direktori keluarga

Super Admin dapat menelusuri keluarga yang terdaftar, membaca profil lengkap setiap anggota dan memeriksa grup yang diikutinya. Direktori hanya membaca data. Pembentukan keluarga melalui aktivasi SK dan tugas operasional BPE tetap berada pada [modul aktivasi](aktivasi.md).

## Menggunakan direktori

1. Masuk melalui pintu Admin. Dari pemilih modul, buka direktori keluarga di `/admin/keluarga`.
2. Cari menurut nama keluarga. Daftar memuat nama dan jumlah anggota, maksimum 20 keluarga per halaman. Nama dapat dicari tanpa membedakan huruf besar dan kecil. Klik judul kolom untuk mengurutkan nama atau jumlah anggota. Urutan mencakup seluruh hasil pencarian. Halaman berikutnya mempertahankan pencarian dan urutan.
3. Nama keluarga tampil sebagai tautan biru. Saat kursor berada di atas nama, muncul latar abu-abu muda dan bingkai tipis. Tekan Tab untuk melihat fokus lalu Enter untuk membuka keluarga. Pilih keluarga untuk melihat alamat keluarga, tanggal pernikahan, serta daftar anggota dengan nama, peran keluarga dan tanggal lahir. Klik judul kolom daftar anggota untuk membalik urutan. Dua keluarga dapat memakai nama yang sama. Tautan memilih keluarga menurut ID.
4. Pilih anggota untuk melihat biodata, penanda profil, hubungan keluarga dan grup yang diikuti. Daftar grup dapat diurutkan menurut nama, status katalog atau status keanggotaan. Seorang anak dapat muncul meskipun belum mempunyai akun login. Periksa status per grup karena satu orang dapat berstatus Aktif di satu grup dan Cuti, Lulus atau Nonaktif di grup lain.

## Data, izin dan batas operasi

| Tampilan | Sumber dan pembatasan |
|---|---|
| Daftar keluarga | `family.id` dan `family.family_name`. Jumlah anggota berasal dari hubungan melalui `profile_family`. |
| Anggota satu keluarga | `profile_family.family_id` menentukan keluarga dan `profile_family.profile_id` menentukan orang dari `profile`. Hubungan keluarga menggunakan `family_role_name` pada pasangan tersebut. Alamat keluarga dan tanggal pernikahan berasal dari `family`, tanggal lahir dari `profile.birthday`. |
| Detail anggota | Kedua ID pada URL harus merujuk pasangan yang ada di `profile_family`. Keanggotaan diambil melalui `profile_group.profile_id` dan `profile_group.group_id` dengan `is_anggota IS TRUE`. Status tersimpan pada relasi. Status operasional grup, aktif atau arsip, ditampilkan terpisah. Penugasan pengurus atau pendamping saja tidak membentuk keanggotaan dalam tampilan ini. |

Server memeriksa Super Admin pada daftar, detail keluarga, dan detail anggota sebelum mengirim data. Halaman detail membaca 37 kolom tabel `profile` yang dipetakan di `src/family-directory/profile-fields.ts`. Bagian identitas, kontak dan alamat, gereja dan pelayanan, Janji Iman, penanda profil, serta referensi sistem disajikan terpisah. Penanda peran pada profil adalah nilai historis. Penugasan efektif akun diperiksa tersendiri oleh sistem otorisasi. Nilai boolean terbaca sebagai **Ya**, **Tidak**, atau **Belum tercatat**. Daftar dan halaman ringkasan hanya memuat kolom yang ditampilkan di tingkat itu. Jika keluarga atau pasangan keluarga–profil tidak ditemukan, halaman tidak membuka data profil itu secara terpisah.

Skema `family` tidak mendefinisikan status operasional keluarga. Direktori tidak menyediakan formulir mutasi, penonaktifan atau penghapusan. Kunjungan ke halaman tidak mengubah akun, profil, keanggotaan, absensi atau histori. Fitur ini tidak membuat jadwal kalender dan tidak memerlukan migrasi.

Halaman berada di `src/app/admin/keluarga/`. Kueri `listFamilies`, `getFamily` dan `getFamilyMember` di `src/family-directory/queries.ts` membatasi proyeksi tiap tampilan.

## Kriteria penerimaan

- Dengan akun Super Admin, cari dua keluarga bernama sama dan buka anak yang belum memiliki akun. Cocokkan hasil dengan ID relasi masing-masing.
- Periksa batas antara keluarga ke-20 dan ke-21, pencarian tanpa hasil, keluarga tanpa anggota, serta anggota tanpa grup. Pastikan nama, jumlah dan tautan tidak bercampur ketika berpindah halaman.
- Buka URL daftar dan kedua detail dari sesi tanpa izin. Ulangi setelah pencabutan peran. Coba URL anggota dengan ID keluarga lain yang tidak terhubung ke profil tersebut.
- Cocokkan status keanggotaan pada grup aktif dan arsip. Relasi pengurus tanpa status anggota harus dikecualikan. Pastikan kontak, virtual account dan penanda profil sintetis muncul hanya di detail anggota untuk Super Admin yang berwenang. Pastikan data kontak dan referensi keuangan profil tidak masuk dalam HTML daftar keluarga atau ringkasan keluarga.
- Periksa tanggal kosong, kolom bernilai 0, penanda Ya/Tidak/kosong, dan ID pengguna kosong pada profil tanpa akun. Uji perubahan arah urutan, pencarian yang tetap aktif dan batas halaman. Uji data dua keluarga berbeda sebelum membuka kembali rincian melalui URL langsung.

Lihat [strategi QA](../qa/strategy.md) dan [matriks akses](../security/permissions.md). Penerimaan operasional dicatat pada matriks UAT yayasan setelah pengujian oleh pemilik proses.
