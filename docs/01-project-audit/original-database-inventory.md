# Audit sumber basis data

**CONFIRMED · pemeriksaan statis.** Terdapat 57 tabel PostgreSQL dalam enam deklarasi Drizzle, 477 kolom, 70 foreign key, 22 indeks bernama dengan CREATE INDEX/CREATE UNIQUE INDEX, 21 constraint UNIQUE, 21 constraint CHECK, satu PK gabungan pada profile_role dan satu enum role_kelompok. Dua view berada di SQL pendamping. Tabel internal jurnal migrasi dibuat runner di skema tersendiri sehingga berada di luar hitungan 57 tabel domain.

| Sumber deklarasi | Tabel | Cakupan |
| --- | ---: | --- |
| `src/db/schema.ts` | 20 | Identitas, keluarga, grup, event, setting, SK dan log pesan |
| `src/db/schema-forms.ts` | 6 | Formulir berversi dan respons |
| `src/db/schema-auth.ts` | 4 | Akun, sesi, pembatas login dan penjadwalan wawancara |
| `src/db/schema-admin.ts` | 4 | Presensi per sesi, daftar ulang dan komitmen persembahan |
| `src/db/schema-core.ts` | 5 | Peran, cabang SK, notifikasi dan audit |
| `src/db/schema-hr.ts` | 18 | Data pegawai, kuota, izin, kalender dan struktur evaluasi |

**Pemeriksaan yang dijalankan.** Nama seluruh tabel pada keenam berkas TypeScript cocok dengan baseline SQL dan snapshot. Nama serta urutan kolom pada 57 blok CREATE TABLE cocok dengan snapshot. Nama seluruh FK, constraint bernama, indeks dan PK gabungan juga cocok. Seluruh kolom tujuan FK terdaftar. Pemeriksaan silang tambahan pada baseline membandingkan definisi kolom (tipe, PK, default, nullability), isi PK gabungan dan UNIQUE, ekspresi CHECK, definisi FK termasuk kedua aksi, susunan kolom indeks, serta nilai enum. Semua definisi yang diperiksa pada SQL cocok dengan snapshot. Pemeriksa rutin `tools/database_docs.py --check` membatasi pemeriksaan SQL pada nama tabel/kolom/constraint dan mendeteksi dokumen turunan yang kedaluwarsa. Pengujian ini memeriksa metadata file. Ia belum menguji perilaku transaksi, definisi objek server, maupun pemulihan cadangan.

**Batas bukti.** Kondisi database pengguna berstatus UNKNOWN. Riwayat jurnal asli hanya memuat satu migrasi. Keberadaan struktur group, event dan evaluasi di skema belum membuktikan adanya alur UI lengkap. Penyimpanan saldo memakai view, sehingga mengubah hanya definisi TypeScript tidak otomatis memperbarui hasil kalkulasinya. DB check pada instalasi yang sudah tercatat tidak memeriksa kembali keseluruhan katalog.

- [Inventaris dan panduan membaca model](../database/README.md)
- [Kamus seluruh kolom](../database/data-dictionary.md)
- [Daftar FK](../database/relationships.md)
- [Diagram fisik](../database/erd.md)
- [Riwayat migrasi, isi view, jalur rilis dan seed](../database/migrations.md)
