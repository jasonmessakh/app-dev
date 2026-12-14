# Arsitektur aplikasi dan batas tanggung jawab

Eunike dipaketkan sebagai satu aplikasi Next.js App Router. Komponen server mengakses PostgreSQL secara langsung atau melalui layanan. Komponen klien menangani interaksi yang memerlukan state, browser storage, pemilihan berkas, navigasi atau unduhan. Tidak ditemukan layanan REST privat terpisah untuk UI. Analisis ini mengacu pada source dan lockfile yang disertakan.

```mermaid
flowchart TD
    A["Browser keluarga atau staf"] --> B["Next.js App Router"]
    B --> C["Formulir dan operasi SK"]
    B --> D["Sesi dan peran"]
    B --> E["Operasi HR"]
    C --> F["Drizzle dan postgres-js"]
    D --> F
    E --> G["pg Pool dan SQL"]
    F --> H["PostgreSQL"]
    G --> H
    C --> I["Volume bukti SK"]
    E --> J["Volume bukti HR"]
```

Diagram merangkum jalur dominan saat runtime. Administrasi akun, Manajemen Grup, absensi anggota, dan direktori keluarga juga memakai pool PostgreSQL di `src/hr/db.ts`. Migrasi rilis memakai klien pg tersendiri.

| Batas | Titik masuk dan keluaran | Kontrak yang perlu dipertahankan |
|---|---|---|
| Next.js | `src/app/layout.tsx`, grup `(user)` dan `(staff)`, `admin`, `hr`, `portal`, `password`. | Grup dalam kurung tidak menjadi segmen publik. Halaman berpola token/id, redirect setelah login dan dua route GET ekspor termasuk antarmuka pengguna. |
| Identitas dan akses | `src/lib/auth.ts`, `src/lib/password.ts`, `src/lib/portal-roles.ts`, `src/hr/auth.ts`, `src/db/account-identity.ts`, `src/db/portal-account.ts`. | `auth_account.id` adalah akun login. `profile.id` adalah aktor HR. `hr_employee.id` dipakai pada data kepegawaian. Handler harus memilih ID sesuai query dan menilai izin lagi di server. |
| Definisi formulir | `src/forms/`, `src/lib/forms-db.ts`, `src/lib/form-parse.ts`, `src/components/form-renderer.tsx`. | Versi aktif dan pilihan setting menjadi definisi tampilan serta input server. Cadangan berbasis kode tersedia untuk empat kode saat versi aktif belum ada. Pencatatan jawaban per versi hanya terjadi bila versionId ada. |
| Pendaftaran dan operasional SK | Aksi di `src/app/(user)/`, `src/app/admin/` dan `src/app/(staff)/wawancara/`. `src/lib/sk-activation.ts` melakukan aktivasi. | Pendaftaran, keluarga dan profil berbagi data dengan pewawancara, absensi dan persembahan. Tautan personal merujuk record tertentu. Bedakan rute web, aksi server dan tafsir pesan WhatsApp. |
| Layanan HR | `src/hr/domain.ts`, `queries.ts`, `leave-service.ts`, `admin-service.ts`, `actions/` dan `proof-storage.ts`. | Pertahankan pemeriksaan aktor, preview, fingerprint, idempotensi pengiriman, transisi status dan transaksi ledger. Kebijakan, jenis dan kalender menentukan hasil preview. |
| SQL/ORM | `src/db/index.ts` membuka client postgres-js untuk Drizzle. `src/hr/db.ts` mengatur pg Pool, parser tanggal/numerik serta transaksi. | Keduanya memakai DATABASE_URL. Sebuah transaksi menggunakan client yang sama hingga commit/rollback. Operasi lintas domain tidak otomatis atomik bila membuka pool lain. |
| Rilis | `src/db/release.ts`, `drizzle/meta/`, baseline SQL dan dua berkas view. | Journal dan checksum melindungi migrasi baseline, dengan pemeriksaan katalog saat adopsi schema. Seed, data demo dan backfill terpisah. Perilaku `--check` tergantung journal yang sudah ada. |
| Paket dan runtime | `package-lock.json` mengunci Next 15.5.29, React/React DOM 19.3.1, Drizzle ORM 0.44.7, pg 8.23.1, postgres 3.4.9, Zod 3.25.76. `Dockerfile` memakai Node 24 Alpine; Compose memakai PostgreSQL 17 Alpine. | Next standalone menyertakan server; Docker menyalin aset `.next/static` dan `public` secara terpisah. Batas body Server Actions 6 MB ditetapkan di `next.config.ts`. |

## Hubungan domain dalam permintaan nyata

**Visi Misi ke keluarga aktif.** Halaman Visi Misi memuat form dan menyimpan hasil. Daftar Visi Misi di admin membentuk tautan lanjut. Halaman pendaftaran dapat membaca kembali data VM dan opsi aktif. Aksi pendaftaran menyimpan pendaftaran bersama respons berversi bila tersedia. Keputusan menunda atau berhenti mempersingkat proses. Jika lanjut, aksi menyiapkan record orang tua, anak yang dicantumkan dan referensi. Admin dapat menjadwalkan wawancara, menindaklanjuti status, kemudian membuat daftar ulang. Penyelesaian form oleh keluarga dan aktivasi oleh petugas merupakan dua langkah terpisah. Formulir keluarga dan transaksi aktivasi memeriksa grup aktif terhadap daftar UUID tipe yang diizinkan untuk orang tua atau anak. Setiap biodata menyimpan pilihan ID grup sendiri. Setelah BPE memeriksa pilihan tersebut, aktivasi menghubungkan keluarga dan profil, mencatat keanggotaan per profil dan menyimpan komitmen positif untuk anak yang baru ditambahkan. Periksa `src/app/(user)/pendaftaran/actions.ts`, `src/app/admin/pendaftaran/actions.ts`, `src/app/admin/daftar-ulang/actions.ts` dan `src/lib/sk-activation.ts`.

**Akun portal ke aktor HR.** Saat login berhasil, token acak dikirim sebagai cookie dan hash disimpan pada sesi. Akun aktif, batas waktu sesi, peran terdahulu dan peran profil membentuk pengguna portal. Untuk layanan HR, `hr_account_directory` menjembatani akun ke profil dan pegawai. `pageUser` dan `requireUser` membedakan parameter peran dan kebutuhan pegawai untuk layanan operasional. Pembagian ini penting saat mengembangkan modul pegawai karena satu akun, satu profil dan satu pegawai memiliki kunci yang berbeda. Lihat `drizzle/hr-directory.sql` dan `src/hr/auth.ts`.

**Permohonan HR ke saldo.** Klien mengirim preview. Server menyusun hasil dari jenis permohonan, tanggal kerja, saldo, aturan, dan pemberi persetujuan. Saat submit, layanan memeriksa ulang hasil dengan fingerprint dan menggunakan kunci idempotensi untuk identifikasi permintaan. Transaksi mencatat permohonan, rincian terkait, alokasi/reservasi bila berlaku, audit dan notifikasi. Bukti disimpan pada volume privat; referensinya dicatat di DB. Bila transaksi gagal, layanan memeriksa apakah file sudah memiliki referensi sebelum menghapus file yatim. Keputusan dan pembatalan memeriksa aktor, status dan versi. Laporan HR membaca data yang telah dicatat. Sumber utama `src/hr/actions/leave.ts`, `src/hr/leave-service.ts`, `src/hr/queries.ts`.

## Batas pengetahuan

Dari `/admin/home`, Manajemen Grup membuka `/admin/group`. BPE dan Super Admin mengelola keanggotaan. Super Admin juga mengatur tipe, status grup, dan penugasan pengurus. Direktori keluarga di `/admin/keluarga` menampilkan profil dan grup dalam mode baca untuk Super Admin. Lihat [Manajemen Grup](../modules/group.md) dan [Direktori Keluarga](../modules/keluarga.md).

Absensi calon SK memakai pasangan pendaftar dan sesi di `attendance_record` serta `attendance_session`. Untuk anggota aktif, pengurus mencatat peserta per profil dan sesi grup di `absensi` serta `absensi_sesi`. Laporan semester membaca daftar peserta saat sesi berlangsung. Kode kedua alur berada di `src/app/admin/absensi/` dan `src/lib/member-attendance.ts`. Presensi pegawai dan payroll masih memerlukan definisi proses dan hak akses dari pemilik produk.

## Kalender dan portal lintas modul

Home Member/Staff, Kalender dan Profil melayani pengguna di HP. Middleware pengalihan desktop mengarahkan permintaan navigasi ke pintu Admin saat konteks berasal dari portal mobile. Server memeriksa kembali otoritas setiap halaman dan aksi menggunakan akun serta peran, terlepas dari cookie tampilan. Dashboard desktop memilih pekerjaan SK, HRD, kalender dan pengaturan akun menurut hak Admin. Tiga pintu autentikasi tetap memakai tabel akun dan sesi yang sama. Hubungan akun ke profil menentukan pemilik data. Peran BPE sendiri memberi cakupan seluruh cabang SK. Proyeksi kalender membaca jadwal dari setiap modul menggunakan identitas yang tepat dan membatasi data di server. Untuk detail cakupan, format acara dan penambahan modul, lihat [kalender](../calendar.md).
