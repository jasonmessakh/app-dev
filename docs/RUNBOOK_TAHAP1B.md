# RUNBOOK – Tahap 1b: login membaca profile_role + unique index relasi

> **Untuk eksekutor (Docker Gordon AI / developer):** dokumen ini sumber kebenaran Tahap 1b.
> **WAJIB** memperbarui *Status* dan *Log Perubahan* setiap menjalankan langkah, menemukan error,
> mengubah perintah, atau mengubah file kode. Riwayat log hanya ditambah, tidak dihapus.
> Prasyarat: `docs/RUNBOOK_TAHAP1.md` seluruh langkah ✅.

## 0. Konteks lingkungan
Sama dengan Tahap 1: project `eunike-clean`, service `web` (container `eunike-clean-web`), service `db`
(`db:5432` / host `localhost:5438`), volume `eunike_clean_pgdata`, website http://localhost:3003.
Kredensial hanya dari `.env`; jangan ditulis/ditampilkan.

## 1. Aturan keras
1. **DILARANG** `docker compose down -v`, `docker volume rm`, `DROP DATABASE`, `TRUNCATE`, menghapus data.
2. **DILARANG** mengubah port, nama service, konfigurasi db, atau volume.
3. **Backup wajib** sebelum migrasi. Gagal backup = berhenti.
4. Migrasi Tahap 1b hanya boleh berisi `CREATE UNIQUE INDEX` dan `CREATE INDEX`. Ada `DROP`, `RENAME`, `ALTER COLUMN`, `SET NOT NULL` → **berhenti**, catat di Log.
5. Bila `CREATE UNIQUE INDEX` gagal karena data dobel: **jangan** menghapus data otomatis. Catat baris dobel, laporkan ke pemilik proyek.
6. Kolom `isRoleX` dan `auth_account.roles` **tidak** dihapus di tahap ini.
7. Restart hanya `web` dengan `--no-deps`.
8. Jangan klaim sukses tanpa output. Tempel ringkasan di Log.

## 2. Perubahan kode
| File | Perubahan |
|---|---|
| `src/lib/auth.ts` | Peran login = gabungan `auth_account.roles` + `profile_role` (via `auth_account.profile_id`). Peta: superadmin→admin, admin_bpe→karyawan, pewawancara→interviewer, karyawan→karyawan, anggota→anggota. `requireRole` tidak diubah. |
| `src/db/schema.ts` | Unique index `profile_family_uq`, `profile_group_uq` + index `profile_family_family_idx`, `profile_group_group_idx`. |

## 3. Langkah eksekusi
Gunakan alias `dbtool` dari RUNBOOK_TAHAP1 §3.

### Langkah 1 – Backup
```bash
mkdir -p backups
docker compose -p eunike-clean -f docker-compose.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backups/backup-tahap1b-$(date +%Y%m%d-%H%M).sql
ls -lh backups/
```

### Langkah 2 – Cek duplikat ulang
```bash
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c \
 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < drizzle/check-duplikat.sql
```
**Lolos bila** dua query pertama (`profile_family`, `profile_group`) `(0 rows)`.

### Langkah 3 – Generate & periksa migrasi
```bash
dbtool "corepack enable && pnpm db:generate"
F="$(ls -t drizzle/*.sql | head -1)"; cat "$F"
grep -nE "DROP|RENAME|ALTER COLUMN|SET NOT NULL" "$F" && echo "STOP" || echo "OK"
```
Isi yang diharapkan: 2× `CREATE UNIQUE INDEX`, 2× `CREATE INDEX`.

### Langkah 4 – Migrate
```bash
dbtool "corepack enable && pnpm db:migrate"
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c \
 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\d profile_family" -c "\d profile_group"'
```

### Langkah 5 – Build & recreate web
```bash
docker compose -p eunike-clean -f docker-compose.yml build web
docker compose -p eunike-clean -f docker-compose.yml up -d --no-deps web
docker logs --tail 50 eunike-clean-web
```

### Langkah 6 – Uji login berbasis profile_role
Ambil satu akun pewawancara yang sudah terhubung profil (`auth_account.profile_id` terisi):
```bash
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c \
"SELECT a.email, a.roles, array_agg(pr.role_code) FROM auth_account a JOIN profile_role pr ON pr.profile_id=a.profile_id GROUP BY 1,2;"'
```
Checklist manual:
- [ ] Admin lama tetap bisa login dan membuka `/admin`
- [ ] Pewawancara tetap bisa membuka dashboard & wawancara, **tidak** bisa membuka `/admin`
- [ ] Uji tambah peran: `INSERT INTO profile_role (profile_id, role_code) VALUES ('<profile_id_uji>','admin_bpe');` → akun itu bisa membuka `/admin` setelah refresh. Lalu hapus baris uji itu kembali (`DELETE FROM profile_role WHERE profile_id='<profile_id_uji>' AND role_code='admin_bpe';`) dan pastikan akses hilang **jika** peran lama akun tidak memberi akses.
- [ ] Terima / Tolak / Reset di `/admin/pendaftaran/[id]` masih tersimpan
- [ ] Aktivasi daftar ulang tidak error (unique index tidak bentrok)
- [ ] Volume `eunike_clean_pgdata` masih ada

## 4. Rollback
Kode: rebuild web dari commit sebelumnya. Index: `DROP INDEX profile_family_uq, profile_group_uq, profile_family_family_idx, profile_group_group_idx;`
(hanya dengan persetujuan pemilik proyek; tidak menghapus data).

## 5. Status (WAJIB diperbarui)
| Langkah | Status | Tanggal | Catatan |
|---|---|---|---|
| 1. Backup | ⬜ | | |
| 2. Cek duplikat | ⬜ | | |
| 3. Generate | ⬜ | | |
| 4. Migrate | ⬜ | | |
| 5. Build & recreate web | ⬜ | | |
| 6. Uji login | ⬜ | | |

Legenda: ⬜ belum · 🟡 berjalan · ✅ sukses · ❌ gagal · ⛔ dihentikan

## 6. Log Perubahan (WAJIB ditambah)
```
### YYYY-MM-DD HH:MM – <eksekutor>
- Langkah / Hasil / Output penting (tanpa kredensial) / Perubahan file / Tindak lanjut
```

### 2026-11-30 – Penyusun runbook
- Hasil: dokumen dibuat; kode auth.ts + schema.ts (index) sudah di repo
- Tindak lanjut: eksekusi Langkah 1–6

## 7. Berikutnya – Tahap 1c (runbook terpisah)
Pewawancara di `interview_schedule` dipindah dari `auth_account.id` ke `profile.id`, akun tanpa profil dibuatkan profil,
login membaca **hanya** `profile_role`, lalu kolom `auth_account.roles` dan `isRoleX` dihapus (paling akhir, setelah backup).
