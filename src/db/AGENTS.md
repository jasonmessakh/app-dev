# Data, identitas, dan rilis

Ikuti AGENTS.md di akar proyek.

1. Baca drizzle.config.ts, skema domain terkait, drizzle/meta/_journal.json dan src/db/release.ts bersama SQL rilis. Cocokkan FK, indeks unik, default dan perilaku penghapusan. View HR berada di drizzle/hr-view.sql dan drizzle/hr-directory.sql.

2. Ikuti keterkaitan auth_account.profile_id, profile.user_id, profile_role dan hr_employee.profile_id sesuai kebutuhan. Bedakan ID akun, profil, user, dan pegawai. Untuk perubahan provisioning, telusuri account-identity.ts, portal-account.ts dan pemanggil di UI Akun.

3. Pertahankan checksum migrasi awal serta keputusan pencabutan peran lama. Saat menambah migrasi, uji pemasangan baru dan peningkatan dari salinan sintetis. Pemeriksaan release --check menggunakan transaksi rollback dan melewati sebagian pekerjaan jika baseline sudah tercatat. Jangan gunakan hasil itu sebagai bukti seluruh migrasi berikutnya berhasil.

4. Gunakan basis data uji khusus. seed-demo menambahkan data latihan, sehingga jalankan hanya pada dataset pengujian yang memang disiapkan untuk seed tersebut.

## Pengajuan keluarga SK

Migrasi 0009 menambahkan tiga FK pada `visi_misi`. Jaga konsistensi seluruhnya NULL atau lengkap serta keunikan keluarga dan periode. Jangan mengisi data lama berdasarkan nama. Pertahankan UUID periode pada perubahan label. Periksa bentuk fisik `form_response.created_at` saat menelusuri jawaban `periode`. Buktikan isi lama tetap utuh setelah dua kali deploy di database uji. [Panduan migrasi](../../docs/database/migrations.md).
