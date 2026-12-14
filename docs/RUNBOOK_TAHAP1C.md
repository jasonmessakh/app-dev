# RUNBOOK – Tahap 1c: semua akun punya profile + pewawancara berbasis profile

> **Untuk eksekutor (Docker Gordon AI / developer):** dokumen ini sumber kebenaran Tahap 1c.
> **WAJIB** memperbarui *Status* dan *Log Perubahan* setiap menjalankan langkah, menemukan error,
> mengubah perintah, atau mengubah file kode. Riwayat log hanya ditambah, tidak dihapus.
> Prasyarat: `RUNBOOK_TAHAP1.md` dan `RUNBOOK_TAHAP1B.md` seluruh langkah ✅.

## 0. Konteks lingkungan
Project `eunike-clean`, service `web` (container `eunike-clean-web`), service `db` (`db:5432` / host `localhost:5438`),
volume `eunike_clean_pgdata`, website http://localhost:3003. Kredensial hanya dari `.env`; jangan ditulis/ditampilkan.
Gunakan alias `dbtool` dari RUNBOOK_TAHAP1 §3.

## 1. Aturan keras
1. **DILARANG** `docker compose down -v`, `docker volume rm`, `DROP DATABASE`, `TRUNCATE`, menghapus data.
2. **DILARANG** mengubah port, nama service, konfigurasi db, atau volume.
3. **Backup wajib** sebelum migrasi. Gagal backup = berhenti.
4. Migrasi Langkah 3 hanya boleh berisi `ALTER TABLE "interview_schedule" ADD COLUMN "interviewer_profile_id"` + foreign key. Ada `DROP`, `RENAME`, `ALTER COLUMN`, `SET NOT NULL` → **berhenti**, catat di Log.
5. **Langkah 7 (1d) TIDAK BOLEH dijalankan** tanpa persetujuan tertulis pemilik proyek di Log.
6. Restart hanya `web` dengan `--no-deps`.
7. Jangan klaim sukses tanpa output. Tempel ringkasan di Log.

## 2. Perubahan kode
| File | Perubahan |
|---|---|
| `src/db/schema-auth.ts` | Kolom baru `interview_schedule.interviewer_profile_id` (nullable, FK ke `profile`) |
| `src/db/backfill-1c.ts` | Akun tanpa profile → dibuatkan profile; `auth_account.roles` → `profile_role`; isi `interviewer_profile_id` |
| `package.json` | Script `db:backfill-1c` |

## 3. Langkah eksekusi

### Langkah 1 – Backup
```bash
mkdir -p backups
docker compose -p eunike-clean -f docker-compose.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backups/backup-tahap1c-$(date +%Y%m%d-%H%M).sql
ls -lh backups/
```

### Langkah 2 – Generate & periksa migrasi
```bash
dbtool "corepack enable && pnpm db:generate"
F="$(ls -t drizzle/*.sql | head -1)"; cat "$F"
grep -nE "DROP|RENAME|ALTER COLUMN|SET NOT NULL" "$F" && echo "STOP" || echo "OK"
```

### Langkah 3 – Migrate
```bash
dbtool "corepack enable && pnpm db:migrate"
docker compose -p eunike-clean -f docker-compose.yml exec -T db sh -c \
 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\d interview_schedule"'
```

### Langkah 4 – Backfill 1c
```bash
dbtool "corepack enable && pnpm db:backfill-1c"
```
**Lolos bila** baris terakhir `akun_tanpa_profile: 0` dan `jadwal_tanpa_profile: 0`.
Skrip aman diulang. Jalankan ulang setiap kali ada jadwal wawancara baru sampai halaman wawancara dipindah ke profile.

### Langkah 5 – Build & recreate web
```bash
docker compose -p eunike-clean -f docker-compose.yml build web
docker compose -p eunike-clean -f docker-compose.yml up -d --no-deps web
docker logs --tail 50 eunike-clean-web
```

### Langkah 6 – Uji regresi
- [ ] Admin bisa login dan membuka `/admin`
- [ ] Pewawancara bisa membuka dashboard & wawancara, **tidak** bisa membuka `/admin`
- [ ] Jadwalkan wawancara baru di `/admin/pendaftaran/[id]` berhasil, lalu jalankan ulang Langkah 4 → `jadwal_tanpa_profile: 0`
- [ ] Terima / Tolak / Reset dan aktivasi daftar ulang masih berjalan
- [ ] Volume `eunike_clean_pgdata` masih ada

### Langkah 7 – (1d) Penghapusan kolom lama ⛔ BUTUH PERSETUJUAN
Hanya bila Langkah 1–6 ✅ dan pemilik proyek menulis persetujuan di Log.
Sebelum dijalankan, kode harus sudah diubah agar login hanya membaca `profile_role` dan halaman wawancara memakai
`interviewer_profile_id`. Lalu: backup baru → hapus kolom `is_role_*` di `profile` dan `auth_account.roles` → generate → periksa → migrate.
Tidak bisa dibalik tanpa restore backup.

## 4. Rollback
Kode: rebuild web dari commit sebelumnya. Kolom baru boleh dibiarkan (nullable, tidak mengganggu).
Profile yang dibuat Langkah 4 tidak dihapus otomatis.

## 5. Status (WAJIB diperbarui)
| Langkah | Status | Tanggal | Catatan |
|---|---|---|---|
| 1. Backup | ⬜ | | |
| 2. Generate | ⬜ | | |
| 3. Migrate | ⬜ | | |
| 4. Backfill 1c | ⬜ | | |
| 5. Build & recreate web | ⬜ | | |
| 6. Uji regresi | ⬜ | | |
| 7. (1d) Hapus kolom lama | ⛔ menunggu persetujuan | | |

Legenda: ⬜ belum · 🟡 berjalan · ✅ sukses · ❌ gagal · ⛔ dihentikan/menunggu

## 6. Log Perubahan (WAJIB ditambah)
```
### YYYY-MM-DD HH:MM – <eksekutor>
- Langkah / Hasil / Output penting (tanpa kredensial) / Perubahan file / Tindak lanjut
```

### 2026-11-30 – Penyusun runbook
- Hasil: dokumen dibuat; schema-auth.ts, backfill-1c.ts, package.json sudah di repo
- Tindak lanjut: eksekusi Langkah 1–6 (Langkah 7 menunggu persetujuan)
