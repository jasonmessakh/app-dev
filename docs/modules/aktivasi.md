# Daftar ulang, keluarga dan aktivasi SK

## Pengajuan dari portal Member

[Aturan Tahap 0](../qa/tahap-0.md) berlaku untuk pengajuan melalui Pendaftaran Anak. BPE mengirim tautan portal. Hanya pengaju yang dapat mengisi daftar ulang, dengan pilihan anak sesuai pendaftaran. Keluarga dan pengaju ditentukan oleh relasi yang telah diverifikasi. Panel menampilkan grup anak dan keterangan pendamping. Tidak ada pilihan untuk mengganti keluarga atau memperbaiki akses pada pengajuan Member ini. Pilih **Lihat aktivasi** untuk data yang sudah aktif.

Aktivasi pada keluarga lama mempertahankan akun, sandi, peran dan grup pribadi orang tua. Sistem tidak membuat akun untuk anak. Pilihan grup pribadi orang tua yang tersimpan pada formulir lama diabaikan ketika keluarga yang ada dipakai kembali. Keluarga baru menggunakan alur publik di bawah.

Keluarga memilih grup melalui formulir daftar ulang. BPE atau Super Admin memeriksa data satu keluarga dari halaman **Daftar Ulang** atau dari detail pendaftaran. Akun orang tua, profil, relasi keluarga, keanggotaan grup dan komitmen anak diproses dalam satu transaksi saat aktivasi.

## Mengisi formulir keluarga

1. Untuk keluarga baru yang diterima, BPE membuat formulir dan membagikan tautan `/daftar-ulang/[token]` dari detail pendaftaran. Periksa nama, email pribadi dan tanggal lahir setiap orang tua yang dicantumkan.
2. Pilih minimal satu grup aktif untuk setiap orang yang didaftarkan. Orang tua keluarga baru dapat memilih KTB Kelompok, KBK 1, KBK 2 atau SK Turra Orangtua. Anak hanya dapat memilih SK Anak Balita saat masuk. [Master grup](group.md).
3. Kirim formulir. Selama statusnya **terisi**, keluarga dapat membuka tautan yang sama untuk mengubah pilihan. Jika grup sudah dinonaktifkan atau dihapus, pilih kembali dari daftar aktif. Jika tab lain sudah menyimpan perubahan lebih dahulu, buka data terbaru sebelum mengirim lagi.

## Mengaktifkan keluarga

1. Di **Admin → Daftar Ulang**, pilih **Tinjau dan aktifkan** pada baris berstatus **terisi**. Periksa nama, alamat dan daftar grup pada masing-masing biodata. Jika ada beberapa kandidat keluarga, cocokkan identitas sebelum memilih keluarga lama atau mengonfirmasi keluarga baru.
2. Jika daftar ulang lama belum memuat grup per orang, minta keluarga membuka kembali tautannya untuk melengkapi data. Lakukan hal yang sama ketika grup yang tersimpan sudah tidak tersedia atau tipenya tidak sesuai dengan biodata orang tersebut. BPE mengaktifkan pilihan yang dikirim keluarga.
3. Klik **Aktifkan daftar ulang**. Periksa status dan pesan hasil untuk keluarga itu. Bila formulir berubah sejak panel dibuka, tinjau isian terbaru. Jika identitas atau status keanggotaan bertentangan, lakukan pemeriksaan sesuai pesan sebelum mencoba lagi.
4. Fitur **Periksa akses** tersedia untuk melengkapi identitas pada data aktif lama yang bukan pengajuan anak tambahan. Perbaikan tersebut terpisah dari pendaftaran anak melalui portal dan tidak mengganti grup.

## Data dan aturan bisnis

| Bagian | Perilaku |
|---|---|
| Isian dan master grup | `daftar_ulang.data` menyimpan pilihan di `anak[n].groupIds` untuk setiap anak yang didaftarkan. Keluarga baru juga mengisi `suami.groupIds` atau `istri.groupIds` sesuai orang tua yang tercantum. Sistem memeriksa status aktif grup dan tipe yang diizinkan saat pengiriman dan aktivasi. |
| Pencocokan keluarga | Pengajuan Member memakai ID keluarga dari Visi Misi. Pada data publik atau lama, BPE meninjau kandidat hasil pencocokan identitas. Periksa data ambigu bersama Super Admin. |
| Orang tua dan login | Setiap orang tua yang tercantum memerlukan email pribadi. Akun baru wajib mengganti sandi awal MM-DD-YYYY pada login pertama. Jika identitas Staff cocok, sistem menambahkan peran Anggota pada profil yang sama dan mempertahankan ID, sandi, serta peran kerjanya. Anak mendapatkan profil keluarga tanpa login Member melalui aktivasi ini. |
| Keanggotaan | Terapkan grup terpilih pada anak dan, untuk keluarga baru, pada orang tua. Jaga peran lain yang telah ada. Status Cuti, Lulus atau Nonaktif tidak dipulihkan otomatis. |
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

Pada basis latihan, akun orang tua baru yang memenuhi kondisi khusus data sintetis memakai sandi privat instalasi. Kasus 10 mewakili keluarga yang sudah ada. Menambah anak tidak membuat akun untuk orang tua tersebut. Uji login keluarga lama dengan akun Member yang memang sudah tersedia.

## Tampilan Admin, Desember 2026

Dari daftar ulang, **Kelola** membuka detail pendaftaran keluarga pada baris tersebut. Untuk keluarga berstatus terisi, **Tinjau dan aktifkan** membuka panel aktivasi. Untuk keluarga yang sudah aktif, kontrolnya bertuliskan **Periksa akses**. Gunakan **Tutup panel** untuk kembali ke daftar.

## Pendamping menurut pengaturan keluarga

Saat keluarga diaktifkan, anak tetap anggota pada grup yang dipilih. Balita memakai kebijakan keluarga pada pengaturan awal. Pada setiap grup yang kebijakan efektifnya melacak pendamping, ayah dan ibu yang terverifikasi memperoleh penanda pendamping. Identitas berasal dari hubungan profil dengan ID keluarga yang sama. Nama yang terlihat sama tidak cukup untuk membuat hubungan. Dua anak dalam satu grup menghasilkan satu pasangan profil orang tua–grup untuk setiap orang tua. Orang tua yang telah menjadi anggota atau pengurus tetap memakai profil dan relasinya sendiri.

Operator memeriksa profil, keluarga dan grup ketika menemui relasi yang bertentangan. Fungsi **Periksa akses** untuk daftar ulang yang sudah aktif tetap mengurus akun orang tua. Untuk penempatan dari masa sebelum kebijakan keluarga, Super Admin membuka [rekonsiliasi di Manajemen Grup](group.md). Pengaitan orang tua ke grup memberi kesempatan mencatat kehadirannya pada sesi berikutnya. Pengurus tetap mengisi kehadiran anak secara tersendiri.

Penempatan otomatis mensyaratkan anak terhubung tepat satu kali ke keluarga pilihannya dan minimal satu orang tua terverifikasi. Untuk tiap peran ayah/ibu yang tersedia, satu profil dewasa harus terhubung unik pada keluarga tersebut. Identitas yang merujuk ke lebih dari satu keluarga atau peran yang sama dua kali perlu ditinjau. Aktivasi membatalkan transaksi bila keluarga Balita yang dipilih tidak dapat dipastikan atau bila penempatan mengharuskan mengaktifkan kembali relasi berstatus lain. Dalam sesi yang dibuka kemudian, anak anggota yang diakui sebagai anak tetap dapat dicatat meski hubungan orang tuanya belum memenuhi syarat.

## Pilihan KTB Kelompok saat pendaftaran ulang

Keluarga baru dapat memilih maksimal satu KTB Kelompok per orang tua. Saat menambah anak pada keluarga lama, gunakan Manajemen Grup untuk perubahan KTB yang terpisah. Penempatan aktif sebagai anggota atau pengurus tetap dibatasi pada satu KTB.
