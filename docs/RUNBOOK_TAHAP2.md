# RUNBOOK – Tahap 2: Modul HR (database Cuti / Izin / Sakit + Evaluasi)

> **Untuk eksekutor (Docker Gordon AI / developer):** dokumen ini sumber kebenaran Tahap 2.
> **WAJIB** memperbarui *Status* dan *Log Perubahan* setiap menjalankan langkah, menemukan error,
> mengubah perintah, atau mengubah file kode. Riwayat log hanya ditambah, tidak dihapus.
> Prasyarat: RUNBOOK_TAHAP1, 1B, 1C Langkah 1–6 ✅ (Langkah 7 Tahap 1c boleh tetap ⛔).

## 0. Konteks lingkungan
Project `eunike-clean`, service `web` (container `eunike-clean-web`), service `db` (`db:5432` / host `localhost:5438`),
volume `eunike_clean_pgdata`, website http://localhost:3003. Kredensial hanya dari `.env`; jangan ditulis/ditampilkan.
Gunakan alias `dbtool` dari RUNBOOK_TAHAP1 §3.

## 1. Aturan keras
1. **DILARANG** `docker compose down -v`, `docker volume rm`, `DROP DATABASE`, `TRUNCATE`, menghapus data.
2. **DILARANG** mengubah port, nama service, konfigurasi db, atau volume.
3. **Backup wajib** sebelum migrasi. Gagal backup = berhenti.
4. Migrasi Tahap 2 hanya boleh berisi `CREATE TABLE "hr_*"`, `CREATE INDEX`, `ADD CONSTRAINT` untuk tabel `hr_*`.
   Ada `DROP`, `RENAME`, `ALTER COLUMN`, `SET NOT NULL`, atau perubahan pada tabel non-`hr_` → **berhenti**, catat di Log.
5. Restart hanya `web` dengan `--no-deps`.
6. Jangan klaim sukses tanpa output. Tempel ringkasan di Log.

## 2. Perubahan kode
| File | Perubahan |
|---|---|
| `drizzle.config.ts` | Mendaftarkan `schema-core.ts` (sebelumnya belum terdaftar) dan `schema-hr.ts` |
| `src/db/schema-hr.ts` | 18 tabel `hr_*` (termasuk `hr_evaluation`, `hr_evaluation_item`) |
| `drizzle/hr-view.sql` | View `hr_balance` (saldo dari ledger) |
| `src/db/seed-hr.ts` | 4 departemen + 8 jenis cuti/izin/sakit (idempotent) |
| `package.json` | Script `db:seed-hr` |

## 3. Langkah eksekusi

### Langkah 0 – Cek konfigurasi schema (WAJIB)
```bash
grep -n "schema-core.ts" drizzle.config.ts && grep -n "schema-hr.ts" drizzle.config.ts
```
Keduanya harus muncul. Jika `schema-core.ts` tidak ada → berhenti.

### Langkah 1 – Backup
```bash
mkdir -p backups
docker compose -p eunike-clean -f docker-compose.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backups/backup-tahap2-$(date +%Y%m%d-%H%M).sql
ls -lh backups/
```

### Langkah 2 – Generate & periksa migrasi
```bash
dbtool "corepack enable && pnpm db:generate"
F="$(ls -t drizzle/*.sql | grep -v hr-view | grep -v check-duplikat | head -1)"; cat "$F"
grep -nE "DROP|RENAME|ALTER COLUMN|SET NOT NULL" "$F" && echo "STOP" || echo "OK"
grep -nE 'CREATE TABLE|ALTER TABLE' "$F" | grep -v '"hr_' && echo "STOP: menyentuh tabel non-hr" || echo "OK: hanya hr_"
```
Bila generate ingin membuat ulang tabel `role`/`profile_role`/`sk_cabang` dst (karena snapshot lama belum mengenal schema-core):
**berhenti**, catat di Log, laporkan ke pemilik proyek.

### Langkah 3 – Migrate + view saldo
```bash
dbtool "corepack enable && pnpm db:migrate"
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c \
 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < drizzle/hr-view.sql
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c \
 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt hr_*" -c "\dv hr_balance"'
```
**Lolos bila** 18 tabel `hr_*` dan view `hr_balance` tampil.

### Langkah 4 – Seed HR
```bash
dbtool "corepack enable && pnpm db:seed-hr"
```
**Lolos bila** muncul `Seed HR selesai: 4 departemen, 8 jenis cuti/izin/sakit.`

### Langkah 5 – Uji constraint (tidak meninggalkan data)
```bash
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
BEGIN;
SAVEPOINT a; INSERT INTO hr_leave_type(id,name,category) VALUES ('X','X','LAINNYA'); ROLLBACK TO a;
SAVEPOINT b; INSERT INTO hr_calendar_day(date,name,kind,source) VALUES ('2027-01-01','Tahun Baru','NATIONAL','uji'),('2027-01-01','Dobel','NATIONAL','uji'); ROLLBACK TO b;
ROLLBACK;
SQL
```
**Lolos bila** kedua INSERT menampilkan error constraint.

### Langkah 6 – Build & recreate web + regresi
```bash
docker compose -p eunike-clean -f docker-compose.yml build web
docker compose -p eunike-clean -f docker-compose.yml up -d --no-deps web
docker logs --tail 50 eunike-clean-web
```
- [ ] Login admin & pewawancara tetap berjalan
- [ ] Pendaftaran SK (Terima/Tolak/Reset, daftar ulang) tetap berjalan
- [ ] Volume `eunike_clean_pgdata` masih ada

## 4. Rollback
Tabel `hr_*` masih kosong (kecuali seed). Bila perlu kembali: restore backup Langkah 1 (dengan persetujuan pemilik proyek),
lalu rebuild web dari commit sebelumnya.

## 5. Status (WAJIB diperbarui)
| Langkah | Status | Tanggal | Catatan |
|---|---|---|---|
| 0. Cek config | ⬜ | | |
| 1. Backup | ⬜ | | |
| 2. Generate | ⬜ | | |
| 3. Migrate + view | ⬜ | | |
| 4. Seed HR | ⬜ | | |
| 5. Uji constraint | ⬜ | | |
| 6. Build & regresi | ⬜ | | |

Legenda: ⬜ belum · 🟡 berjalan · ✅ sukses · ❌ gagal · ⛔ dihentikan

## 6. Log Perubahan (WAJIB ditambah)
```
### YYYY-MM-DD HH:MM – <eksekutor>
- Langkah / Hasil / Output penting (tanpa kredensial) / Perubahan file / Tindak lanjut
```

### 2026-11-30 – Penyusun runbook
- Hasil: dokumen dibuat; schema-hr.ts, hr-view.sql, seed-hr.ts, drizzle.config.ts, package.json sudah di repo
- Catatan: konfigurasi pada ZIP lokal telah memuat schema-core.ts; schema-hr.ts ikut didaftarkan pada Tahap 2
- Tindak lanjut: eksekusi Langkah 0–6

## 7. Berikutnya – Tahap 2b (runbook terpisah)
Port halaman & logika dari aplikasi Cuti: pengajuan karyawan, persetujuan atasan (tidak boleh menyetujui diri sendiri),
dashboard HRD, kalender & kebijakan, cuti bersama, laporan/export, memakai login staf dan `profile_role`.
