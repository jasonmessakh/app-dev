# Profil pengguna

Member dan Staff yang memakai akun yang sama melihat biodata pribadi di `/profil`. Pilih **Edit profil**, perbarui kolom yang diperlukan, lalu **Simpan profil**. Nama lengkap juga menjadi nama tampilan akun. Email login dikenali dari kartu akun, sedangkan email kontak di bagian biodata bersumber dari `profile.profile_email`. Nilai lama yang kosong diberi keterangan **Belum tercatat**.

| Bagian | Cakupan |
|---|---|
| Edit sendiri | Foto, nama lengkap/depan/belakang, jenis kelamin, tanggal lahir, nomor HP, alamat pribadi, status hubungan, agama, gereja, pelayanan, serta alat musik. Perubahan alamat berlaku pada profil individu. Alamat rumah tangga pada direktori berasal dari `family.family_address`. |
| Dikelola administrasi | Email login/kontak, virtual account, kode anggota, peran, penugasan serta status internal. Form menggunakan daftar kolom yang diizinkan di server. |
| Foto | Unggah JPG, PNG atau WebP hingga 5 MiB dan 40 megapiksel. Server mengoreksi orientasi, mengecilkan hingga 512 × 512, menyandikan ulang ke WebP dan menyimpan data URI di `foto_profile`. Foto lama berupa alamat HTTPS masih dapat ditampilkan. Foto dapat dihapus dari layar edit. |
| Profil belum tertaut | Pengguna melihat nama, email akun dan petunjuk menghubungi pengelola agar akun ditautkan dengan profil yang tepat. |
| Konflik perubahan | Server mencocokkan revisi form dengan profil pada saat penyimpanan. Jika biodata berubah dari tab atau pintu portal lain, muat ulang dan tinjau ulang perubahan. |

## Kata sandi

**Ganti kata sandi** membuka `/password`. Isikan sandi saat ini, sandi baru 12–256 karakter dan konfirmasi. Server memeriksa sandi saat ini dan memastikan sandi baru berbeda. Setelah berhasil, seluruh sesi akun dicabut dan pengguna masuk kembali melalui pintu semula.

## Pemeliharaan dan pengujian

Halaman dan aksi tersedia di `src/app/profil/`. Daftar kolom profil yang dapat disunting dan validasi foto berada di `profile-data.ts`. Satu transaksi PostgreSQL mengunci akun dan profil, menyimpan biodata serta menyelaraskan nama tampilan. Identitas profil berasal dari akun pada sesi server. Alur sandi menggunakan `src/app/password/page.tsx` dan `src/hr/actions/auth.ts`.

Pada PostgreSQL lokal berakhiran `_test`, jalankan `node --import tsx --test tests/profile/self.integration.ts`. Skenario mencakup izin, penolakan kolom administratif, konflik revisi, foto, edit lintas akun, serta akun nonaktif atau belum tertaut. Untuk verifikasi portal, jalankan `node --import tsx --test tests/profile/self.browser.ts` dengan `SK_TEST_APP_URL` dan `SK_TEST_CHROMIUM` seperti [strategi QA](../qa/strategy.md). Tes browser masuk melalui kedua pintu, menyunting biodata, mengganti sandi serta memeriksa pencabutan sesi.
