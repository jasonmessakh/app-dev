# Pengembangan dan operasi

## Menjalankan dari salinan proyek

Kebutuhan berdasarkan `Dockerfile` dan `docker-compose.yml` adalah Node 24, npm dan PostgreSQL 17. Untuk pengembangan langsung, buat database kosong milik lingkungan pengembangan, ekspor `DATABASE_URL` ke proses shell, atur `APP_URL` sesuai origin aplikasi, lalu siapkan dua direktori lokal untuk lampiran. Skrip DB dijalankan langsung oleh Node dengan `--import tsx`; sediakan variabel lingkungan sebelum menjalankannya.

```sh
npm ci --legacy-peer-deps --no-audit --no-fund
export APP_URL=http://localhost:3000
export HR_PROOF_DIR="$PWD/hr-private" UPLOAD_DIR="$PWD/uploads"
mkdir -p -m 700 "$HR_PROOF_DIR" "$UPLOAD_DIR"
npm run db:check
npm run db:deploy
npm run db:import:groups -- --check
npm run db:import:groups
npm run dev
```

Gunakan direktori data **di luar repositori** apabila bekerja dengan data operasional. Salin `.env.example` ke `.env` privat saat memakai Compose. `db:deploy` menjalankan migrasi, seed opsi dan seed versi awal empat form. `db:demo` tersedia secara eksplisit bagi database demo atau uji. Untuk membuat administrator lokal lihat `src/db/create-user.ts` serta runbook lama. Nama akun, peran dan sandi awal minimum 12 karakter diperlukan. Argumen proses dapat terlihat oleh pengguna host; gunakan lingkungan pengembangan terisolasi.

| Pengaturan | Dibaca oleh | Nilai / efek |
|---|---|---|
| `DATABASE_URL` | `src/db/index.ts`, `src/hr/db.ts`, `src/db/release.ts`, konfigurasi Drizzle | Aplikasi menggunakan postgres.js dan pool pg untuk mengakses database yang sama. Tetapkan URL ter-encode untuk karakter khusus dalam kredensial. |
| `EUNIKE_DB_PASSWORD`, `EUNIKE_COMPOSE_DATABASE_URL` | Compose | Password layanan DB wajib diisi. Override DSN opsional berlaku untuk web/migrate. Untuk instalasi lama pertahankan nilai yang sudah dikelola. |
| `APP_URL` | `src/lib/wa.ts` | Origin untuk tautan pendaftaran, isian keluarga dan daftar ulang. Compose standar membaca `APP_URL` dari shell atau `.env`; nilai kosong atau belum diatur memakai `http://localhost:3003`. Compose lab memakai `http://localhost:3004`. |
| `APP_TIMEZONE` | `src/hr/domain.ts` | Zona kalender HR. Bawaan `Asia/Jakarta`. |
| `UPLOAD_DIR`, `HR_PROOF_DIR` | `src/lib/storage.ts`, `src/hr/proof-storage.ts` | Bawaan `/app/uploads` dan `/app/hr-private`. Volume Compose dipasang ke dua lokasi ini. |
| `NODE_ENV` | Login dan registrasi SW | Mode production memasang cookie Secure dan mengaktifkan registrasi service worker. Gunakan HTTPS untuk origin publik. |
| `BETTER_AUTH_SECRET`, `SMTP_*` | Templat lingkungan / Compose | Belum ditemukan pembacaan oleh alur sesi atau pengiriman email aktif di `src/`. Sesi aktif dibuat oleh `src/lib/auth.ts`. |

## Build dan rilis

Jalankan `npm run typecheck`, suite terkait dan `npm run build`. `next.config.ts` menetapkan keluaran standalone. Untuk uji hasil build di luar Docker, salin `public/` ke `.next/standalone/public/` dan `.next/static/` ke `.next/standalone/.next/static/`, kemudian jalankan `npm start` dengan `PORT`, `HOSTNAME`, `APP_URL` dan `DATABASE_URL` lingkungan tersebut. Tahap terakhir Dockerfile sudah menyalin aset ini.

Compose membangun web dan image migrator terpisah; `db` sehat lebih dulu, lalu `migrate` menyelesaikan `db:deploy`, kemudian `web` diluncurkan. Untuk **lingkungan lokal baru dan terisolasi**: `docker compose config --quiet` kemudian `docker compose up -d --build`. Konfigurasi mengikat PostgreSQL ke loopback `5438` dan web ke `3003` serta menggunakan nama container dan volume tetap. Menjalankan salinan Compose pada daemon yang sama bisa mengenai layanan/volume instalasi lama meskipun nama project berbeda. Gunakan host/daemon uji terpisah atau berikan nama container, volume dan port terisolasi sebelum uji berdampingan.

Saat menyiapkan tautan SK bagi keluarga, isi `APP_URL` di `.env` dengan alamat aplikasi yang dapat dibuka penerima, termasuk skema dan port bila diperlukan. Sesudah memperbarui konfigurasi Compose standar, jalankan `docker compose up -d --no-deps web` pada instalasi yang dituju. Periksa origin efektif dengan `docker compose exec web printenv APP_URL`, lalu periksa awalan tautan keluarga melalui akun uji.

Untuk daftar ulang SK, jalankan simulasi dan impor master pada layanan `migrate` setelah migrasi. Pertahankan konfigurasi project, env dan volume tujuan yang sudah dipakai. [Perintah dan hasil yang diperiksa](../modules/group.md).

Catat tag image, checksum migrasi, hasil build/smoke, versi schema/backup dan siapa yang memberi persetujuan rilis. Tidak ditemukan konfigurasi reverse proxy atau pipeline deployment aktif di unggahan. Untuk pembaruan instalasi lama ikuti [runbook integrasi HR](../RUNBOOK_INTEGRASI_HR.md), termasuk verifikasi volume yang benar. Eksekusi produksi adalah pekerjaan operator terpisah.

## Backup, pemulihan, rollback

1. Identifikasi database, image lama, dua lokasi lampiran dan waktu penghentian penulisan yang konsisten. Simpan dump `pg_dump -Fc` serta salinan kedua volume SK/HR pada titik pemeliharaan yang sama dengan hak akses terbatas.
2. Verifikasi daftar isi dengan `pg_restore -l`, ukuran, checksum dan jumlah berkas di kedua salinan; arsipkan konfigurasi lewat pengelola rahasia. Jangan memasukkan data atau rahasia ke Git maupun ZIP sumber.
3. Pulihkan terlebih dahulu ke database **baru** dengan `pg_restore --exit-on-error --no-owner -d "$RESTORE_DATABASE_URL" backup.dump`. Siapkan DSN privat yang menunjuk database pemulihan. Pulihkan salinan lampiran ke direktori terpisah, pertahankan ownership dan izin terbatas. Cocokkan jumlah record, sampel hubungan ID berkas dan hasil baca bukti oleh peran berwenang.
4. Untuk rollback, pilih image sebelumnya hanya jika sesuai dengan schema saat ini. Jika perlu mengembalikan data, uji pasangan image lama, dump dan snapshot lampiran di lingkungan terpisah. Pertimbangkan transaksi yang terjadi sejak backup, persetujuan dan jendela henti sebelum pengalihan. Uji login, aktivasi keluarga dan laporan HR sesudah pemulihan.

## Pemantauan

`docker compose ps` menampilkan status ketiga layanan. Pantau keluaran migrate, error web, kapasitas database dan dua volume lampiran. Perintah `docker compose logs --tail=100 web migrate` diperuntukkan operator lokal yang berwenang. Samarkan DSN, identitas keluarga, token, jawaban dan nama lampiran saat membagikan cuplikan. Healthcheck PostgreSQL memakai `pg_isready`; healthcheck web hanya melakukan GET halaman awal. Tambahkan uji transaksi sintetis pada staging untuk memastikan hak akses dan query DB secara terpisah.

Layanan HR menulis `audit_log` lewat `src/hr/leave-service.ts` dan `src/hr/admin-service.ts`. Penerima notifikasi dan log peristiwa domain mengikuti sumber masing-masing. Penanganan error sejumlah aksi publik menggunakan `console.error(e)`; periksa kemungkinan informasi pribadi pada log aktual. Sistem metrik terpusat, tracing, pengiriman alert, penjadwalan `db:expire`, kebijakan retensi, RPO dan RTO operasional memerlukan konfirmasi. Catat pemilik dan target saat organisasi menetapkannya.

## Pembaruan portal dan kalender

Untuk instalasi yang sedang berjalan, ikuti [langkah cadangan, pembangunan image, migrasi dan verifikasi Compose](../CHECKPOINT_PORTAL_KALENDER.md). Pertahankan konfigurasi privat, project dan volume milik instalasi. Berkas `.env.eunike-lab-01.example` merupakan templat untuk lab baru. Untuk lab yang sudah berisi data, gunakan file env milik lab tersebut.

## Pemeriksaan rilis koreksi izin

Untuk peningkatan dari 0005, jalankan urutan cadangan, simulasi dan migrasi pada [panduan skema 0006](../database/migrations.md#migrasi-0006-dan-saldo-koreksi). Uji akun Atasan 1, pegawai dan HRD pada lingkungan penerimaan. Cocokkan saldo negatif sebelum terbitnya kuota bebas baru, sesudah terbit, dan setelah kebijakan yang sama diterapkan ulang. Cocokkan rekap bulan kejadian dan Excel. [Skenario pengguna](../qa/koreksi-izin-atasan.md).

## Peningkatan absensi keluarga dari 0006

Gunakan skema 0007 bersama versi aplikasi yang membaca snapshot lama dan baru. Di lingkungan uji lokal terisolasi, simpan ringkasan pertemuan lama, jalankan migrasi, lalu bandingkan rincian, angka semester dan berkas Excel. Pada basis penerimaan, ubah pengaturan tipe tujuan resmi, pindahkan grup ke tipe tersebut lalu buka sesi berikutnya. Bandingkan hasil terhadap konfigurasi tujuan dan periksa riwayat sesi pertama pada semester yang sama dan lihat kalender grup. Migrasi tidak menerapkan rekonsiliasi. Pada aplikasi, Super Admin memakai **Manajemen Grup → Tipe → Rekonsiliasi pendamping**, memeriksa grup yang dimaksud dan mengonfirmasi hasil yang masih mutakhir. [Langkah operator](../modules/group.md) · [Uji penerimaan](../qa/absensi-keluarga.md).

## Rilis pertemuan dan KTB

Uji pemasangan kosong dan peningkatan dari 0007 pada basis lokal terisolasi. Sebelum peralihan rilis, identifikasi kasus satu orang memiliki dua KTB Kelompok aktif sebagai anggota atau pengurus. Simpan keputusan koreksi operasional terpisah dari tes migrasi. Bandingkan daftar dan rekap pertemuan lama. Gunakan dua grup, satu orang yang terdaftar di keduanya dan akun di luar cakupan untuk UAT BOR, pemindai massal, kalender serta pembatalan. [Matriks uji dan prasyarat](../qa/bor-pertemuan-qr.md).
