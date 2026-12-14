# Daftar ulang, keluarga dan aktivasi SK

Keluarga memilih grup melalui formulir daftar ulang. BPE atau Super Admin memeriksa data satu keluarga dari halaman **Daftar Ulang** atau dari detail pendaftaran. Akun orang tua, profil, relasi keluarga, keanggotaan grup dan komitmen anak diproses dalam satu transaksi saat aktivasi.

## Mengisi formulir keluarga

1. Setelah pendaftaran diterima, BPE membuat formulir dan menyampaikan tautan `/daftar-ulang/[token]` kepada keluarga. Pada detail pendaftaran yang belum aktif, pilih **Salin tautan keluarga** di samping **Kirim WA**. Untuk latihan, buka tautan demo pada jendela privat sebagai keluarga. Periksa nama, email pribadi dan tanggal lahir orang tua serta data anak yang didaftarkan.
2. Pada biodata ayah, ibu dan setiap anak yang dicantumkan, centang minimal satu grup aktif untuk orang tersebut. Formulir menampung maksimal empat anak. Satu orang boleh memilih beberapa grup. Pilihan orang tua berasal dari KTB Kelompok, KBK 1, KBK 2 dan SK Turra Orangtua. Pilihan anak berasal dari SK Anak Balita, SK Anak Kecil dan SK Anak Besar. [Rincian master, urutan dan jumlah pilihan](group.md).
3. Kirim formulir. Selama statusnya **terisi**, keluarga dapat membuka tautan yang sama untuk mengubah pilihan. Jika grup sudah dinonaktifkan atau dihapus, pilih kembali dari daftar aktif. Jika tab lain sudah menyimpan perubahan lebih dahulu, buka data terbaru sebelum mengirim lagi.

## Mengaktifkan keluarga

1. Di **Admin → Daftar Ulang**, pilih **Tinjau dan aktifkan** pada baris berstatus **terisi**. Periksa nama, alamat dan daftar grup pada masing-masing biodata. Jika ada beberapa kandidat keluarga, cocokkan identitas sebelum memilih keluarga lama atau mengonfirmasi keluarga baru.
2. Jika daftar ulang lama belum memuat grup per orang, minta keluarga membuka kembali tautannya untuk melengkapi data. Lakukan hal yang sama ketika grup yang tersimpan sudah tidak tersedia atau tipenya tidak sesuai dengan biodata orang tersebut. BPE mengaktifkan pilihan yang dikirim keluarga.
3. Klik **Aktifkan daftar ulang**. Periksa status dan pesan hasil untuk keluarga itu. Bila formulir berubah sejak panel dibuka, tinjau isian terbaru. Jika identitas atau status keanggotaan bertentangan, lakukan pemeriksaan sesuai pesan sebelum mencoba lagi.
4. Untuk keluarga yang sudah aktif dan akses orang tuanya perlu dilengkapi, pilih **Periksa akses** lalu **Periksa dan lengkapi akses Member orang tua**. Aksi ini memeriksa akun orang tua. Keanggotaan grup lama tidak diisi secara otomatis melalui perbaikan akses.

## Data dan aturan bisnis

| Bagian | Perilaku |
|---|---|
| Isian dan master grup | `daftar_ulang.data` menyimpan array ID grup pada `suami.groupIds`, `istri.groupIds` dan setiap `anak[n].groupIds`. Sistem memeriksa kembali status aktif grup dan UUID tipe yang diizinkan untuk setiap biodata saat formulir dikirim dan saat BPE mengaktifkan keluarga. |
| Pencocokan keluarga | Tepat satu keluarga dengan kedua nama orang tua dan kontak yang cocok dapat dipilih otomatis. Kondisi lainnya memerlukan keputusan BPE. Nama dan tanggal lahir dipakai saat mencocokkan anak lama. Identitas anak yang ambigu perlu diperiksa. |
| Orang tua dan login | Setiap orang tua yang tercantum memerlukan email pribadi. Akun baru wajib mengganti sandi awal DDMMYYYY pada login pertama. Jika identitas Staff cocok, sistem menambahkan peran Anggota pada profil yang sama dan mempertahankan ID, sandi, serta peran kerjanya. Anak mendapatkan profil keluarga tanpa login Member melalui aktivasi ini. |
| Keanggotaan | Untuk setiap orang, aktivasi menambahkan pasangan ID profil dan ID grup pilihannya ke `profile_group` dengan `status=Aktif` dan `isAnggota=true`. Profil orang tua atau anak lama yang cocok juga memperoleh pilihannya. Pasangan Aktif yang sudah ada memakai relasi yang sama. Grup lain beserta penugasan pengurus dan pendamping tetap tersimpan. Relasi pilihan dengan status lain memerlukan pemeriksaan dan transaksi dibatalkan. |
| Komitmen dan hasil | Nominal positif untuk anak yang baru ditambahkan menghasilkan komitmen `persembahan` pada semester berjalan. Keberhasilan menulis `familyID`, `activatedAt` dan `activatedBy` serta mengubah status daftar ulang menjadi aktif. Konflik menghentikan transaksi sebelum perubahan keluarga diterbitkan. |

Menurut catatan pemetaan sebelumnya, berkas rujukan Xano `registration_sk_daftarUlangr.xs` mendefinisikan tabel `RegistrationSKOldMember`. Kolom `groupSuami`, `groupIstri` dan `groupAnak1` sampai `groupAnak4` menunjukkan pilihan terpisah per orang. Di SuperApp, tiap pilihan disimpan sebagai ID grup lokal dan diterapkan ke profil oleh layanan aktivasi. Berkas Xano tersebut menjelaskan struktur data dan tampilan tersimpan. Ekspor asli Xano tidak disertakan dalam ZIP ini. Untuk memeriksa urutan aksi API lama, gunakan ekspor endpoint dari sistem asal.

## Skenario penerimaan

- Gunakan satu keluarga dengan dua anak. Pilih grup berbeda untuk ayah, ibu dan kedua anak, termasuk dua grup untuk salah seorang dari mereka. Setelah aktivasi, bandingkan ID profil dan grup pada tiap baris keanggotaan dengan biodata yang dikirim.
- Ulangi dengan keluarga lama, anak yang sudah memiliki profil, serta penugasan pengurus atau pendamping. Periksa bahwa ID profil dan tugas lama terjaga. Pastikan aktivasi ulang atau pengiriman dari dua tab tidak menggandakan relasi.
- Coba mengosongkan pilihan grup salah satu orang. Ulangi saat sebuah grup telah dinonaktifkan atau ketika daftar ulang terisi dari versi lama belum memiliki pilihan. Periksa bahwa keluarga mendapat petunjuk koreksi sebelum diaktifkan.
- Periksa penolakan pada konflik identitas, status keanggotaan selain Aktif dan akses BPE yang telah dicabut. Keluarga kedua harus tetap pada status semula. Setelah aktif, pengiriman ulang melalui formulir publik harus mempertahankan data aktif.

`npm run test:sk:db` menjalankan uji integrasi SK. Sesudah memasang master dengan `npm run db:import:groups`, jalankan uji browser `npm run test:sk:activation-ui`. Tetapkan `SK_TEST_APP_URL` ke aplikasi lokal dan `DATABASE_URL` ke PostgreSQL lokal yang sama dengan nama basis data berakhiran `_test`. Gunakan Chromium Playwright atau tetapkan `SK_TEST_CHROMIUM` ke lokasi Chromium pengujian. [Data latihan](../CHECKPOINT_DATA_DEMO.md) · [Penerimaan portal pada rilis 1 Desember](../qa/portal-kalender.md).

## Sumber implementasi

- `src/app/(user)/daftar-ulang/[token]/`, `src/lib/daftar-ulang.ts` dan `src/lib/sk-groups.ts`
- `src/app/admin/daftar-ulang/` serta `src/app/admin/pendaftaran/[id]/page.tsx`
- `src/lib/sk-family-match.ts`, `src/lib/sk-activation.ts`, `src/lib/member-provisioning.ts` dan `src/lib/member-password.ts`
- `tests/sk/activation.integration.ts` dan `tests/sk/activation.browser.ts`

## Hasil uji rilis 2 Desember 2026

Lima uji integrasi SK lulus pada PostgreSQL 17.10. Pengujian formulir dan panel admin pada build produksi lulus di Chromium 158 dengan viewport 390 × 844. Saat tipe grup berubah setelah formulir dibuka, pengiriman ditolak dan pilihan dapat diperbaiki. Sesudah aktivasi, empat profil memiliki keanggotaan Aktif sesuai pilihannya. UAT BPE di instalasi yayasan masih terbuka. [Hasil uji impor dan migrasi](group.md).

## Pemeliharaan setelah aktivasi

Sesudah aktivasi, BPE dan Super Admin dapat menemukan orang yang sama pada [Manajemen Grup](group.md) untuk menambah, memperbarui atau memindahkan keanggotaan. Periksa keluarga profil ketika dua nama sama.

## Pengurutan pada halaman Admin

Tabel keluarga yang diterima dapat diurutkan menurut pasangan, SK, status, tanggal pengisian dan tanggal aktivasi. Pada panel peninjauan, **Urutkan** menyusun biodata per orang berdasarkan peran, nama, email, tanggal lahir atau grup pilihan. Urutan tampilan tidak mengubah data keluarga yang diajukan atau hasil pencocokan.

Pada basis latihan baru, pendaftaran fiktif 09 dan 10 menggunakan sandi awal privat instalasi untuk empat alamat orang tua yang sudah ditetapkan. Operator mengambilnya sesuai [panduan akun demo lokal](../DEMO_TESTING_2027.md#akun-dan-pintu-masuk). Pengelola tetap mengaktifkan daftar ulang sebelum orang tua masuk. Lihat [skenario akun demo SK](pendaftaran-sk.md#latihan-operator-dengan-data-2027).

## Tampilan Admin, Desember 2026

Dari daftar ulang, **Kelola** membuka detail pendaftaran keluarga pada baris tersebut. Untuk keluarga berstatus terisi, **Tinjau dan aktifkan** membuka panel aktivasi. Untuk keluarga yang sudah aktif, kontrolnya bertuliskan **Periksa akses**. Gunakan **Tutup panel** untuk kembali ke daftar.

## Pendamping menurut pengaturan keluarga

Saat keluarga diaktifkan, anak tetap anggota pada grup yang dipilih. Balita memakai kebijakan keluarga pada pengaturan awal. Pada setiap grup yang kebijakan efektifnya melacak pendamping, ayah dan ibu yang terverifikasi memperoleh penanda pendamping. Identitas berasal dari hubungan profil dengan ID keluarga yang sama. Nama yang terlihat sama tidak cukup untuk membuat hubungan. Dua anak dalam satu grup menghasilkan satu pasangan profil orang tua–grup untuk setiap orang tua. Orang tua yang telah menjadi anggota atau pengurus tetap memakai profil dan relasinya sendiri.

Operator memeriksa profil, keluarga dan grup ketika menemui relasi yang bertentangan. Fungsi **Periksa akses** untuk daftar ulang yang sudah aktif tetap mengurus akun orang tua. Untuk penempatan dari masa sebelum kebijakan keluarga, Super Admin membuka [rekonsiliasi di Manajemen Grup](group.md). Pengaitan orang tua ke grup memberi kesempatan mencatat kehadirannya pada sesi berikutnya. Pengurus tetap mengisi kehadiran anak secara tersendiri.

Penempatan otomatis mensyaratkan anak terhubung tepat satu kali ke keluarga pilihannya dan minimal satu orang tua terverifikasi. Untuk tiap peran ayah/ibu yang tersedia, satu profil dewasa harus terhubung unik pada keluarga tersebut. Identitas yang merujuk ke lebih dari satu keluarga atau peran yang sama dua kali perlu ditinjau. Aktivasi membatalkan transaksi bila keluarga Balita yang dipilih tidak dapat dipastikan atau bila penempatan mengharuskan mengaktifkan kembali relasi berstatus lain. Dalam sesi yang dibuka kemudian, anak anggota yang diakui sebagai anak tetap dapat dicatat meski hubungan orang tuanya belum memenuhi syarat.

## Pilihan KTB Kelompok saat pendaftaran ulang

Formulir menerima maksimal satu KTB Kelompok per orang. Saat memilih grup untuk satu orang tua, periksa apakah profil sudah mempunyai keanggotaan atau penugasan pengurus aktif pada KTB Kelompok yang aktif. Satu profil memperoleh satu slot untuk tipe tersebut. Jika pilihan KTB keluarga lama bertabrakan dengan penempatan aktif, transaksi aktivasi berhenti tanpa mengubah keluarga. BPE dapat meminta keluarga memilih KTB lama atau mengelola perpindahan terlebih dahulu pada `/admin/group`. Periksa pula apakah penugasan pengurus memerlukan keputusan Super Admin. Pilihan grup orang lain dalam keluarga diperiksa berdasarkan profil masing-masing. [Aturan relasi](group.md#penempatan-ktb-kelompok).
