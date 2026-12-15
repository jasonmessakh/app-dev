# Pembaruan SuperApp Eunike, portal dan kalender

## Instruksi untuk Docker Gordon

Gunakan dokumen ini sebagai panduan eksekusi rilis. Perbarui tabel **Status lokal** dan tambahkan entri **Log perubahan** setiap kali menjalankan langkah, menemukan kendala, mengubah perintah, atau mengubah file. Catat hasil pemeriksaan, waktu, dan nama layanan. Rahasiakan kata sandi, URL koneksi berkredensial, nama pemohon, dan isi lampiran.

Panduan utama berlaku untuk instalasi **yang sedang berjalan** dengan project Compose `eunike-clean`, database `eunike-clean-db`, web `eunike-clean-web`, port web `3003`, port host PostgreSQL `5438`, dan volume `eunike_clean_pgdata`. Perintah menggunakan Bash, misalnya Bash di WSL dengan akses Docker Desktop. Pertahankan satu sesi shell untuk seluruh langkah. Direktori kerja adalah folder hasil ekstraksi baru yang berisi `docker-compose.yml`. Simpan folder proyek lama sampai hasil uji lokal dicatat.

Untuk instalasi lab, gunakan project, file env, Compose, nama layanan dan volume lab yang sudah dipakai. Panduan [pembaruan portal](../CHECKPOINT_PORTAL_KALENDER.md) memberi contoh opsi lab dan port 3004. Blok berikut mengacu pada nama kontainer, volume dan image **instalasi standar**.

### 1. Kenali instalasi dan siapkan backup

```bash
set -euo pipefail
set +x
umask 077
dc() { docker compose -p eunike-clean -f docker-compose.yml "$@"; }
DB=eunike-clean-db
WEB=eunike-clean-web
test "$(docker inspect -f '{{.State.Running}}' "$DB")" = true
test "$(docker inspect -f '{{.State.Running}}' "$WEB")" = true
test "$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}' "$DB")" = eunike_clean_pgdata
DB_ID=$(docker inspect -f '{{.Id}}' "$DB")
stamp=$(date +%Y%m%d-%H%M%S)
backup="$(cd .. && pwd)/backup-eunike-$stamp"
mkdir -p "$backup"
old_image="eunike-clean-web:sebelum-hr-$stamp"
docker image tag "$(docker inspect -f '{{.Image}}' "$WEB")" "$old_image"
printf '%s\n' "$old_image" > "$backup/web-image.txt"

# Ambil nilai aktual hanya ke lingkungan proses. Jangan tampilkan output docker inspect lengkap.
export EUNIKE_DB_PASSWORD="$(docker exec "$DB" printenv POSTGRES_PASSWORD)"
export EUNIKE_COMPOSE_DATABASE_URL="$(docker exec "$WEB" printenv DATABASE_URL)"
test -n "$EUNIKE_DB_PASSWORD" && test -n "$EUNIKE_COMPOSE_DATABASE_URL"
dc config --quiet
docker exec "$DB" sh -ec 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$backup/database.dump"
test -s "$backup/database.dump"
docker exec -i "$DB" pg_restore -l < "$backup/database.dump" > "$backup/daftar-arsip.txt"
test -s "$backup/daftar-arsip.txt"
```

Kedua variabel memakai sandi dan koneksi yang telah digunakan instalasi tersebut. Untuk pemakaian Compose berikutnya, kelola nilai yang sama melalui `.env` privat atau pengelola rahasia yang biasa dipakai. Paket menyertakan contoh konfigurasi standar dan lab. Jika pemeriksaan layanan atau volume gagal, cocokkan lingkungan sebelum melanjutkan.

### 2. Bangun image dan simulasikan migrasi

```bash
dc build migrate web
dc run --rm --no-deps migrate npm run db:check
```

Pemeriksaan skema dasar yang berhasil mencetak `Pemeriksaan migrasi selesai (rollback).` Migrasi membandingkan struktur dengan skema Drizzle dalam transaksi. Ia dapat menambahkan objek yang diperlukan ke skema lokal dan menghentikan proses bila tipe, constraint, relasi atau identitas yang ada tidak cocok. Riwayat Drizzle lama tetap tersedia. Bila ada konflik data atau profil ambigu, simpan pesan singkat di log dan periksa sumber data sebelum mengubahnya.

Migrasi data `0001_admin_role_groups` dijalankan oleh `db:deploy`. Kode `admin_bpe` dan `hrd` mempertahankan penugasan profil dan mendapat kelompok `admin`. Cocokkan jumlah akun dan penugasan profil sebelum dan sesudah proses pada salinan data uji.

Rilis mencakup 18 tabel `hr_*`, view saldo dan direktori akun HR, penanda akun aktif, kewajiban mengganti kata sandi, dan pembatas percobaan login. Data pegawai dan lampiran menggunakan profil inti, tabel `hr_attachment`, dan volume privat. Port, service, dan volume PostgreSQL mengikuti instalasi lokal. Volume `eunike_sk_uploads` dan `eunike_hr_private` menyimpan berkas di luar umur kontainer web.

### 3. Salin lampiran lama dan terapkan rilis

Lakukan saat waktu pemeliharaan disepakati. Web berhenti sementara selama pengambilan salinan akhir dan penerapan migrasi. Database tetap berjalan.

```bash
skdir=$(docker exec "$WEB" sh -c 'printf "%s" "${UPLOAD_DIR:-/app/uploads}"')
hrdir=$(docker exec "$WEB" sh -c 'printf "%s" "${HR_PROOF_DIR:-/app/hr-private}"')
has_sk=$(docker exec "$WEB" sh -c 'if test -d "$1"; then echo ya; else echo kosong; fi' sh "$skdir")
has_hr=$(docker exec "$WEB" sh -c 'if test -d "$1"; then echo ya; else echo kosong; fi' sh "$hrdir")
dc stop web
docker exec "$DB" sh -ec 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$backup/database-final.dump"
test -s "$backup/database-final.dump"
docker exec -i "$DB" pg_restore -l < "$backup/database-final.dump" > "$backup/daftar-final.txt"

copy_uploads() {
  local origin="$1" volume="$2" folder="$3"
  mkdir -p "$backup/$folder"
  docker cp "$WEB:$origin/." "$backup/$folder/"
  docker run --rm --network none --entrypoint sh \
    --mount "type=bind,src=$backup/$folder,dst=/src,readonly" \
    --mount "type=volume,src=$volume,dst=/dst" eunike-clean-web:local -ec '
      cd /src
      find . -type f -exec sha256sum {} \; > /tmp/salin.sha256
      cp -an /src/. /dst/
      if test -s /tmp/salin.sha256; then cd /dst; sha256sum -c /tmp/salin.sha256 >/dev/null; fi'
}
if test "$has_sk" = ya; then copy_uploads "$skdir" eunike_sk_uploads sk-uploads; fi
if test "$has_hr" = ya; then copy_uploads "$hrdir" eunike_hr_private hr-private; fi
dc run --rm --no-deps migrate npm run db:deploy
dc run --rm --no-deps migrate npm run db:import:groups -- --check
# Tinjau hasil simulasi dan selesaikan konflik master sebelum menerapkan impor.
dc run --rm --no-deps migrate npm run db:import:groups
dc up -d --no-deps --no-build web
test "$(docker inspect -f '{{.Id}}' "$DB")" = "$DB_ID"
```

Jika pengarsipan, penyalinan, atau pemeriksaan hash gagal sebelum migrasi dimulai, jalankan kembali kontainer web lama dengan `docker start "$WEB"`, lalu catat kendalanya. Database yang tidak cocok membatalkan transaksi skema. Jika skema berhasil tetapi seed terputus, perbaiki penyebabnya dan ulangi `db:deploy`. Seed mengenali data yang telah ada. Lindungi direktori backup karena dapat memuat informasi keluarga dan pegawai.

Periksa ringkasan status lama yang dilaporkan oleh pemeriksaan migrasi. Untuk nilai yang belum dikenal atau kosong, rekonsiliasi bersama pemilik data pada salinan uji sebelum memperbarui instalasi. Simulasi impor master mengakhiri transaksi dengan rollback. Periksa perbedaan yang dilaporkan, terutama benturan nama dengan UUID lain. Pada basis data kosong, master resmi memuat 31 tipe dan 114 grup. Dari 96 grup aktif, 36 tersedia pada setiap biodata orang tua dan 38 pada biodata anak. Periksa bahwa SK Guru-Online terhubung ke SK Guru dan tidak ditawarkan kepada anak.

### 4. Cek layanan dan alur operasional

```bash
dc ps
docker inspect -f '{{.State.Health.Status}}' eunike-clean-web
docker exec -i "$DB" sh -ec 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
SELECT count(*) AS tabel_hr
FROM information_schema.tables
WHERE table_schema='public' AND table_type='BASE TABLE' AND left(table_name,3)='hr_';
SELECT to_regclass('public.hr_balance'), to_regclass('public.hr_account_directory');
SELECT count(*) AS departemen FROM hr_department;
SELECT count(*) AS jenis FROM hr_leave_type;
SELECT code, nama, kelompok FROM role WHERE code IN ('admin_bpe', 'hrd') ORDER BY code;
SQL
```

Tunggu hingga web berstatus `healthy`. Instalasi awal memiliki 18 tabel HR, dua view yang disebutkan, empat departemen, dan delapan jenis. Pada database yang telah dikonfigurasi, bandingkan data master dengan riwayat setempat.

1. Buka `/` dari jendela privat. Uji Visi Misi tanpa login dan satu contoh alur SK di salinan database. Gunakan `/masuk/member`, `/masuk/staff` dan `/masuk/admin` untuk ketiga pintu. Pastikan alamat HTTPS yayasan dapat dibuka dari HP peserta bila akan dipakai dalam pertemuan sambutan.
2. Login sebagai Super Admin. Buka **Akun & Peran → Data pegawai** pada baris akun yang tepat. Lengkapi data kepegawaian dan peran. Di **Pengaturan cuti**, verifikasi kalender kerja dan terbitkan kuota sesuai kebijakan. Siapkan pegawai, Atasan 1 dan Admin HRD berbeda.
3. Dari kelompok Staff di HP, buka **Cuti, Sakit, dan Izin**, pilih **Ajukan permohonan**, tinjau rincian dan kirim. Cocokkan cadangan saldo, setujui sebagai Atasan 1, lalu periksa hari efektif di Kalender. Di **Ruang Admin HRD**, pilih tahun dan filter, lalu unduh rekap Excel. Cocokkan nama pegawai serta hari Izin, Sakit dan Cuti dengan tabel dan detail harian, termasuk satu pegawai tanpa pengajuan. Uji dampak penarikan atau pembatalan.
4. Uji akun Member yang merangkap Staff di kedua pintu pribadi. Pastikan urutan menu Member lalu Staff, akses Home, Kalender, Profil serta penggantian sandi. Pada salinan uji, aktivasi orang tua baru meminta sandi awal MM-DD-YYYY dan penggantian saat login pertama. Aktivasi orang tua dengan akun Staff yang cocok mempertahankan ID akun, penugasan dan sandinya.
5. Tandai kehadiran calon SK dari dua cabang pada pintu Staff sebagai Admin BPE. Bandingkan data pada desktop. Pindahkan jadwal wawancara ke pewawancara lain, lalu cocokkan kalender HP dan Admin. Coba URL pengelolaan akun sebagai BPE dan URL administrasi SK sebagai HRD untuk memeriksa pembatasan akses.
6. Catat hasil, bukti dan versi pada Dokumen 06. Ikuti [skenario portal dan kalender](../qa/portal-kalender.md) dan [ketentuan modul berjadwal](../calendar.md) ketika memperbarui pengujian rilis berikutnya.

### Pemulihan

Jika pembaruan web perlu dibatalkan, gunakan tag image lama dari `web-image.txt`. Dengan variabel lingkungan sebelumnya, jalankan `docker image tag "$old_image" eunike-clean-web:local` lalu `dc up -d --no-build --no-deps web`. Tabel tambahan dan lampiran tetap berada pada volume. Pemulihan isi database dari dump memerlukan keputusan pemilik karena transaksi setelah backup dapat hilang. Untuk verifikasi backup, arahkan restore ke database terpisah.

### Instalasi baru atau database pengujian

Gunakan Docker context dan volume terpisah dari instalasi operasional untuk pengujian. Pada instalasi baru tanpa data, isi `EUNIKE_DB_PASSWORD` privat dan jalankan layanan `db`, `migrate`, lalu `web` melalui Compose. Akun awal dapat dibuat menggunakan `npm run db:create-user -- <email> <sandi-awal> "<nama>" admin` di service `migrate`. Pakai sandi sementara unik minimal 12 karakter, hindari penyimpanan di riwayat perintah, lalu ganti pada login pertama. Instalasi lama memakai akun yang sudah ada.

## Status lokal

| Langkah | Status | Waktu | Hasil singkat |
|---|---|---|---|
| Identifikasi database dan backup | Menunggu eksekusi lokal | | |
| Build Docker dan simulasi migrasi | Menunggu eksekusi lokal | | |
| Backup akhir, lampiran, migrasi, dan penggantian web | Menunggu eksekusi lokal | | |
| Pemeriksaan data, portal, aktivasi, kalender dan UAT SK/HR | Menunggu eksekusi lokal | | |

## Log perubahan

| Waktu | Pelaksana | Hasil dan tindak lanjut |
|---|---|---|
| 30 November 2026 | Penyusun paket | Logika dan layar Cuti v0.1.0 dipindahkan ke SuperApp. Akun, hak akses, notifikasi, audit, dan lampiran telah dihubungkan ke skema gabungan. |
| 30 November 2026 | Pengujian paket | Pemeriksaan TypeScript dan build produksi lulus. Delapan uji aturan cuti dan 15 skenario integrasi lulus pada PostgreSQL 17 dengan data sintetis. |
| 30 November 2026 | Pengujian migrasi | Simulasi dan penerapan dari skema ZIP lokal mempertahankan ID, data SK uji, pengaturan, dan riwayat migrasi. Penerapan ulang mempertahankan penugasan peran saat ini. Uji konflik membatalkan transaksi. |
| 30 November 2026 | Pengujian browser | Chromium pada ukuran desktop dan ponsel berhasil menjalankan login bersama, penggantian sandi, pengajuan beserta bukti PDF, persetujuan, ekspor CSV HRD, dan pembatalan dengan pengembalian saldo. Pemeriksaan hak akses juga lulus. |
| 1 Desember 2026 | Pengujian rilis portal | Pada data sintetis, 50 pengujian otomatis lulus. Peningkatan dua kali mempertahankan jumlah 10 akun dan 17 penugasan profil. Uji Chromium memeriksa alur HP dan akses desktop. Rincian tersedia di [hasil verifikasi](../qa/portal-kalender.md). |

Build dan uji browser menggunakan server produksi Next.js pada lingkungan uji. Penerapan Docker, pencocokan saldo operasional, dan penerimaan pengguna di instalasi yayasan masih menunggu pelaksanaan lokal.

## Latihan restore pada target terpisah

Contoh ini berlaku di sesi Bash pada bagian 1 setelah dump dan daftar isi tersedia. Pengujian memakai kontainer baru dengan jaringan terisolasi, tanpa port host dan tanpa mount volume database operasional. Pilih arsip serta catatan kontrol dari waktu yang sama. Isi folder backup tetap privat.

```bash
(
  set -euo pipefail
  set +x
  archive="$backup/database.dump"
  if test -s "$backup/database-final.dump"; then archive="$backup/database-final.dump"; fi
  test -s "$archive"
  POSTGRES_PASSWORD=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')
  export POSTGRES_PASSWORD
  restore_id=$(docker run -d --rm --network none \
    -e POSTGRES_PASSWORD -e POSTGRES_USER=eunike_controle \
    -e POSTGRES_DB=eunike_restore_test postgres:17-alpine)
  trap 'docker stop "$restore_id" >/dev/null' EXIT
  ready=0
  for attempt in $(seq 1 60); do
    if docker exec "$restore_id" pg_isready -h 127.0.0.1 \
      -U eunike_controle -d eunike_restore_test >/dev/null; then
      ready=1
      break
    fi
    sleep 1
  done
  test "$ready" = 1
  docker exec -i "$restore_id" pg_restore --exit-on-error \
    --no-owner --no-privileges -U eunike_controle \
    -d eunike_restore_test < "$archive"
  docker exec -i "$restore_id" psql -X -v ON_ERROR_STOP=1 \
    -U eunike_controle -d eunike_restore_test <<'SQL'
SELECT current_database() AS database_uji;
SELECT count(*) AS keluarga FROM family;
SELECT count(*) AS pendaftaran FROM registration_sk;
SELECT count(*) AS akun_portal FROM auth_account;
SQL
)
```

Cocokkan tiga hitungan dengan catatan awal dan, bila diperlukan, masukkan pemeriksaan ID sintetis yang telah dipilih. Catat arsip, referensi bukti, waktu, dan hasil di matriks UAT. Pemeriksaan lampiran dilakukan terpisah menggunakan salinan berkas dan checksum pada bagian 3.

Untuk membatalkan perubahan isi database operasional, pemilik data menilai dampak transaksi setelah waktu backup dan menyetujui rencana pemulihan secara khusus. Contoh latihan di atas hanya menyentuh kontainer yang dibuat oleh blok tersebut.

