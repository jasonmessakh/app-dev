# RUNBOOK – Tahap 1 (Inti): role, profile_role, sk_cabang, notification, audit_log

> **Untuk eksekutor (Docker Gordon AI / developer):**
> Dokumen ini adalah sumber kebenaran untuk Tahap 1.
> **WAJIB** memperbarui bagian *Status* dan *Log Perubahan* setiap kali menjalankan langkah,
> menemukan error, mengubah perintah, atau mengubah file kode. Jangan menghapus riwayat log, hanya menambah.

---

## 0. Konteks lingkungan

| Item | Nilai |
|---|---|
| Compose project | `eunike-clean` (`-p eunike-clean -f docker-compose.yml`) |
| Service web / container | `web` / `eunike-clean-web` |
| Service database | `db` (dari app: `db:5432`, dari host: `localhost:5438`) |
| Volume data | `eunike_clean_pgdata` (**JANGAN DIHAPUS**) |
| Website lokal | http://localhost:3003 |
| Kredensial | Baca dari `.env` (`DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_DB`). **Jangan** menulis atau menampilkan kredensial di dokumen ini, di log, atau di source. |

## 1. Aturan keras (tidak boleh dilanggar)

1. **DILARANG** `docker compose down -v`, `docker volume rm`, `DROP DATABASE`, `TRUNCATE`, atau mengosongkan tabel.
2. **DILARANG** mengubah port, nama service, konfigurasi database, atau volume di `docker-compose.yml`.
3. **Backup wajib** sebelum migrasi (Langkah 1). Kalau backup gagal, **berhenti**.
4. Kalau file migrasi hasil generate berisi `DROP`, `ALTER COLUMN ... TYPE`, `RENAME`, atau `SET NOT NULL` pada tabel lama, **berhenti**, jangan jalankan migrate, lalu catat di Log dan laporkan ke pemilik proyek.
5. Tahap 1 **hanya menambah** tabel, kolom (`auth_account.profile_id`), enum, dan index. Kolom `isRoleX` lama **tidak** diubah.
6. Restart hanya service `web` (`--no-deps`). Service `db` tidak boleh di-recreate.
7. Jangan mengklaim sukses tanpa output yang membuktikannya. Tempel ringkasan output di Log.

## 2. File yang terlibat

| File | Fungsi |
|---|---|
| `src/db/schema-core.ts` | Tabel baru: `role`, `profile_role`, `sk_cabang`, `notification`, `audit_log`, enum `role_kelompok` |
| `src/db/schema-auth.ts` | Kolom baru `auth_account.profile_id` |
| `drizzle.config.ts` | Mendaftarkan `schema-core.ts` |
| `src/db/seed-core.ts` | Seed 13 peran + 3 cabang SK (idempotent) |
| `src/db/backfill-roles.ts` | `isRoleX` → `profile_role`; `auth_account` → `profile` (lewat email) (idempotent) |
| `drizzle/check-duplikat.sql` | Cek data dobel sebelum unique index Tahap 1b |
| `package.json` | Script `db:seed-core`, `db:backfill-roles` |

## 3. Persiapan: kontainer Node sementara

Image web produksi (standalone) tidak berisi `drizzle-kit`/`tsx`. Jalankan tool DB dari kontainer Node sementara di jaringan Compose yang sama.

```bash
# Cari nama network Compose (biasanya eunike-clean_default)
docker network ls | grep eunike-clean

# Alias perintah (ganti NETWORK bila berbeda). DATABASE_URL diambil dari .env, host-nya harus "db".
NETWORK=eunike-clean_default
alias dbtool='docker run --rm -it --network $NETWORK --env-file .env -v "$PWD":/app -w /app node:24-alpine sh -c'
```

> Bila `DATABASE_URL` di `.env` memakai host selain `db:5432`, tambahkan `-e DATABASE_URL=...` dengan host `db` tanpa menuliskannya ke file.

Install dependensi sekali (di dalam folder proyek, tidak mengubah image web):
```bash
dbtool "corepack enable && pnpm install --frozen-lockfile || pnpm install"
```

## 4. Langkah eksekusi

### Langkah 1 – Backup database (WAJIB)
```bash
mkdir -p backups
docker compose -p eunike-clean -f docker-compose.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backups/backup-tahap1-$(date +%Y%m%d-%H%M).sql
ls -lh backups/
```
**Lolos bila:** file backup > 0 byte dan berisi `CREATE TABLE`. Folder `backups/` jangan di-commit.

### Langkah 2 – Generate migrasi
```bash
dbtool "corepack enable && pnpm db:generate"
ls -t drizzle/*.sql | head -1
```
**Periksa file SQL terbaru.** Isinya hanya boleh:
- `CREATE TYPE "role_kelompok"`
- `CREATE TABLE` untuk `role`, `profile_role`, `sk_cabang`, `notification`, `audit_log`
- `ALTER TABLE "auth_account" ADD COLUMN "profile_id"` + foreign key
- `CREATE INDEX` / `ADD CONSTRAINT` untuk tabel baru

```bash
grep -nE "DROP|RENAME|ALTER COLUMN|SET NOT NULL" "$(ls -t drizzle/*.sql | head -1)" && echo "STOP: ada perubahan destruktif" || echo "OK: hanya penambahan"
```
Jika **STOP**: jangan lanjut. Catat isi baris tersebut di Log.

### Langkah 3 – Terapkan migrasi
```bash
dbtool "corepack enable && pnpm db:migrate"
```
**Lolos bila:** tidak ada error. Verifikasi:
```bash
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c \
 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt role" -c "\dt profile_role" -c "\dt sk_cabang" -c "\dt notification" -c "\dt audit_log" -c "\d auth_account"'
```

### Langkah 4 – Seed inti
```bash
dbtool "corepack enable && pnpm db:seed-core"
```
**Lolos bila:** muncul `Seed inti selesai: 13 peran, 3 cabang SK.` Aman diulang.

### Langkah 5 – Backfill peran
```bash
dbtool "corepack enable && pnpm db:backfill-roles"
```
**Lolos bila:** tampil jumlah per kolom `isRoleX`, jumlah `auth_account` yang terhubung, dan ringkasan `profile_role`.
Daftar "akun belum punya profile" **dicatat di Log** (nama + email boleh, tanpa password). Akun ini ditangani manual di Tahap 1b.

### Langkah 6 – Cek data dobel
```bash
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c \
 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < drizzle/check-duplikat.sql
```
**Lolos bila:** semua query `(0 rows)`. Bila ada baris, catat di Log. **Jangan menghapus data dobel otomatis.**

### Langkah 7 – Build & recreate web saja
```bash
docker compose -p eunike-clean -f docker-compose.yml build web
docker compose -p eunike-clean -f docker-compose.yml up -d --no-deps web
docker compose -p eunike-clean -f docker-compose.yml ps
docker logs --tail 50 eunike-clean-web
```
**Lolos bila:** build sukses, container `eunike-clean-web` *running*, `db` tidak di-recreate, http://localhost:3003 terbuka.

### Langkah 8 – Uji regresi manual
- [ ] Login admin/staf masih bisa (login masih membaca peran lama, harus tetap jalan)
- [ ] `/admin/pendaftaran/[id]`: tombol Terima / Tolak / Reset menyimpan status
- [ ] Form Visi Misi dan pendaftaran publik bisa dibuka
- [ ] Halaman pewawancara masih menampilkan jadwal
- [ ] `docker volume ls | grep eunike_clean_pgdata` masih ada

## 5. Rollback (hanya bila perlu)

Tahap 1 hanya menambah objek, jadi aplikasi lama tetap jalan walau rollback tidak dilakukan.
Bila tetap harus kembali: **restore dari backup Langkah 1** ke database (konfirmasi pemilik proyek dulu), lalu rebuild web dari commit sebelumnya. Jangan menghapus volume.

## 6. Status (WAJIB diperbarui)

| Langkah | Status | Tanggal | Catatan singkat |
|---|---|---|---|
| 1. Backup | ⬜ belum | | |
| 2. Generate migrasi | ⬜ belum | | |
| 3. Migrate | ⬜ belum | | |
| 4. Seed inti | ⬜ belum | | |
| 5. Backfill peran | ⬜ belum | | |
| 6. Cek duplikat | ⬜ belum | | |
| 7. Build & recreate web | ⬜ belum | | |
| 8. Uji regresi | ⬜ belum | | |

Legenda: ⬜ belum · 🟡 berjalan · ✅ sukses · ❌ gagal (lihat Log) · ⛔ dihentikan (aturan keras)

## 7. Log Perubahan (WAJIB ditambah, jangan dihapus)

Format setiap entri:
```
### YYYY-MM-DD HH:MM – <eksekutor>
- Langkah: <nomor>
- Hasil: sukses / gagal / dihentikan
- Output penting: <ringkas, tanpa kredensial>
- Perubahan file/perintah: <file yang diubah + alasan, atau "tidak ada">
- Tindak lanjut: <apa yang perlu dilakukan berikutnya>
```

### 2026-11-30 – Penyusun runbook
- Langkah: –
- Hasil: dokumen dibuat
- Output penting: –
- Perubahan file/perintah: file Tahap 1 (schema-core, seed-core, backfill-roles, check-duplikat) sudah ada di repo
- Tindak lanjut: eksekusi Langkah 1–8

## 8. Setelah Tahap 1 selesai (jangan dikerjakan di runbook ini)

Tahap 1b (runbook terpisah): login & menu membaca `profile_role`, pewawancara dipindah ke `profile`,
unique index (`profile_family`, `profile_group`, `persembahan`), FK yang kurang, enum status, lalu penghapusan kolom `isRoleX` paling akhir.
