# Basis data Eunike

Dokumentasi ini mengikuti rilis yang disertakan di ZIP. Skema utama PostgreSQL adalah `public`. Compose memilih `postgres:17-alpine`. Drizzle mendefinisikan struktur dalam enam berkas TypeScript. Area SK dan portal memakai Drizzle dengan driver `postgres` di `src/db/index.ts`. Layanan HR memakai pool `pg` dan SQL berparameter melalui `src/hr/db.ts`. Keduanya membaca `DATABASE_URL`.

| Referensi | Isi |
| --- | --- |
| [Kamus data](data-dictionary.md) | Seluruh 584 kolom dalam 71 tabel (snapshot 0009), tipe, nilai default, kolom wajib, primary key, indeks, constraint unik dan check |
| [Peta relasi](relationships.md) | 106 foreign key lengkap dengan kolom asal, kolom tujuan, ON UPDATE dan ON DELETE |
| [ERD](erd.md) | Diagram fisik per berkas skema |
| [Migrasi dan view](migrations.md) | Jalur adopsi skema, view di luar snapshot, role lama, seed dan batas pemeriksaan drift |
| [Inventaris awal](../01-project-audit/original-database-inventory.md) | Hitungan, sumber dan bukti pemeriksaan yang mendasari dokumentasi ini |

## Inventaris tabel menurut fungsi

| Fungsi | Tabel dan isi |
| --- | --- |
| Identitas yayasan | `user` menyimpan identitas pengguna lama. `profile` memuat identitas orang, atribut anggota dan flag peran lama. `family` memuat keluarga. `profile_family` menghubungkan profil dengan keluarga dan menyimpan peran keluarga. |
| Kelompok dan kegiatan | `group_type` mengelompokkan jenis grup. `group` menyimpan grup. `profile_group` menyimpan keanggotaan per pasangan profil–grup, dengan status wajib Aktif, Cuti, Lulus atau Nonaktif. `event_type` dan `event` menyimpan jenis serta jadwal kegiatan. `event_group` mengaitkan kegiatan dengan grup. Riwayat katalog dan perubahan per profil berada di `group_history`; petugas merujuk ke `auth_account.id`. |
| Seleksi calon SK | `setting` menampung kategori, nilai, label dan metadata pilihan. `visi_misi` menyimpan masukan awal keluarga. `registration_sk` menampung berkas pendaftaran. `registration_sk_children` menyimpan anak. `registration_sk_parents` dan `registration_sk_reference` menyimpan isian bertoken. `message_log` merekam pesan dengan kanal, penerima dan status. |
| Wawancara dan presensi | `interview_schedule` menyimpan akun/profil pewawancara dan hasil. `registration_sk_interviewer` mempunyai struktur penugasan tersendiri. `attendance_session` dan `attendance_record` dipakai alur admin absensi saat ini. `jadwal_calon_sk` dan `absensi_calon_sk` tetap ada dalam rilis dengan struktur presensi ayah/ibu tersendiri. |
| Daftar ulang dan komitmen | `daftar_ulang` menyimpan token, isian, status dan jejak aktivasi keluarga. `persembahan` menyimpan komitmen anak per periode. |
| Versi formulir | `form` menunjuk versi aktif menurut aplikasi. `form_version` menampung nomor dan status publikasi. `form_section` dan `form_question` menyusun pertanyaan, pilihan, kondisi tampil dan urutannya. `form_response` menyimpan versi serta subjek kiriman. `form_answer` menyimpan nilai jawaban per pertanyaan. |
| Akses portal | `auth_account` menyimpan akun login, hash sandi dan tautan ke profil. `auth_session` menyimpan hash token dan kedaluwarsa. `login_limit` merekam percobaan login per email. `role` memuat kode peran dan kelompoknya, `profile_role` memuat pemberian peran ke profil. |
| Dukungan lintas modul | `sk_cabang` adalah master cabang SK. `notification` menyimpan notifikasi per ID pengguna lama. `audit_log` menyimpan tindakan, entitas, pelaku dan detail terstruktur. |
| Pegawai dan struktur HR | `hr_department` menyimpan unit kerja dan hari libur mingguan. `hr_employee` mengaitkan kode pegawai dengan profil serta masa kerja. `hr_assignment` menyimpan unit penempatan bertanggal efektif. `hr_reporting_line` mengaitkan pegawai dengan atasan. |
| Kalender, kebijakan dan hak | `hr_calendar_year` mengatur verifikasi dan versi kalender. `hr_calendar_day` menyimpan hari libur umum atau per unit. `hr_policy` mencatat kebijakan kuota per unit dan tahun. `hr_leave_type` menyimpan aturan per jenis izin. `hr_entitlement` memisahkan hak per pegawai, tahun dan jenis kuota. |
| Permohonan HR | `hr_request` mencatat pengajuan, snapshot kebijakan, status, versi dan kunci idempotensi. `hr_request_day` menyimpan bobot rekap per tanggal kerja. Sesudah koreksi, permohonan dan snapshot menyimpan durasi efektif. Riwayat sebelum/sesudah ada di `hr_request_correction`; `hr_correction_charge` memuat kewajiban potongan efektif. `hr_allocation` memetakan porsi kuota yang dipakai. `hr_leave_ledger` mencatat perubahan saldo per hak. `hr_decision` mencatat tindakan keputusan. `hr_attachment` memuat kunci file, nama, MIME dan ukuran. File fisik berada di penyimpanan privat. `hr_mandatory_batch` mencatat publikasi cuti bersama per unit. |
| Evaluasi pegawai | `hr_evaluation` memuat pegawai, periode dan status. `hr_evaluation_item` memuat sasaran, bobot dan rating. Pembuatan tabel dan aturan validasi fisik dapat diperiksa di `schema-hr.ts`. |

## Hubungan yang dijaga aplikasi

- `auth_account.profile_id` memiliki FK dan indeks unik. Fungsi `linkAccountProfile` memeriksa ambiguitas email, profil yang sudah terpakai, serta pemakaian ulang `user_id`. Pada baseline, `profile.user_id` mempunyai FK ke `user.id` tanpa indeks unik. Pahami perbedaannya ketika mengimpor data lama.
- `form.active_version_id` dan pasangan `form_response.subject_type/subject_id` digunakan oleh aplikasi tanpa FK ke tabel subjek. Pembaca formulir mengambil versi aktif melalui `src/lib/forms-db.ts`. Pemeriksaan keutuhan isian perlu mengikuti jenis subjeknya.
- `registration_sk.visi_misi_id` memiliki FK ke `visi_misi`. Kolom balik `visi_misi.registration_sk_id` tidak memiliki FK. `daftar_ulang.family_id` diisi saat aktivasi di `src/lib/sk-activation.ts`, tanpa constraint referensial SQL.
- `audit_log.actor_id` bersifat opsional dan sengaja dideklarasikan tanpa FK dalam `src/db/schema-core.ts`. Sebaliknya pelaku pada `hr_decision.actor_id` harus mengacu pada `profile.id`. `interview_schedule.interviewer_id` mengacu pada akun, sedangkan `interviewer_profile_id` mengacu pada profil.
- Prefix `hr_` menyatakan ruang data HR. ID departemen berupa teks. ID cabang SK berupa UUID dengan kode terpisah. Keduanya memiliki arti bisnis berbeda bahkan ketika label unit mirip.
- Waktu pada tabel lama umumnya bertipe `timestamp` tanpa zona waktu. Banyak tabel portal/HR memakai `timestamp with time zone`. Tanggal kerja HR memakai `date` dan parser OID 1082 mempertahankan representasi string. Periksa tipe per kolom sebelum mengubah konversi tanggal.

## Memperbarui referensi

Sesudah perubahan skema dan pembuatan snapshot, jalankan `python3 tools/database_docs.py --write`, periksa perubahan pada tiga dokumen turunan dan jalankan `python3 tools/database_docs.py --check`. Perbarui penjelasan tabel, tautan logis, view dan alur migrasi secara manual. Cocokkan isi diff dengan SQL aktual dan jalankan pengujian DB pada basis data pengujian terisolasi.

## Pembacaan direktori keluarga

Direktori mengambil keluarga dari `family` dan orang dari `profile` melalui pasangan unik di `profile_family`. Anak tanpa akun tetap dapat ditampilkan. Anggota grup dibaca melalui `profile_group.is_anggota`, dengan status keanggotaan dari baris yang sama. `group.is_active` dan `group_type.is_active` adalah status katalog. Skema keluarga tidak memiliki padanan status tersebut. Direktori baru tidak menulis tabel dan tidak membawa migrasi. [Pemetaan kolom ke tampilan](../modules/keluarga.md).

## Identitas peserta keluarga dan penugasan otomatis

Kebijakan per UUID tipe memilih peserta saat sesi dibuka. Satu profil mempunyai satu baris kehadiran dalam sesi. Relasi anak–orang tua pada saat pembukaan dan kunjungan pendamping bernama dicatat terpisah. Dengan demikian, pengurus yang juga orang tua dan orang tua dari dua saudara dapat dirujuk berulang dengan satu status kehadiran. Untuk sesi sebelum migrasi, gunakan daftar peserta asli. [Migrasi dan verifikasi](migrations.md) · [Kamus data](data-dictionary.md) · [Relasi](relationships.md).

Dua view pada migrasi 0007 menampilkan kebijakan. `group_type_attendance_settings` mencakup seluruh tipe, termasuk yang belum memiliki grup. `group_attendance_policy` menampilkan kebijakan efektif setiap grup. Setiap UUID tipe, termasuk tiga tipe anak resmi, dapat memiliki konfigurasi tersimpan yang menggantikan pengaturan awal. Untuk grup tanpa tipe, roster mengikuti anggota aktif saja. Snapshot Drizzle memuat tabel dan view tersebut.

## Kelas BOR dan sumber absensi pertemuan

`sk_meeting` menyimpan jenis, tanggal WIB, sasaran kelas BOR atau jendela QR serta pembatalan. `absensi_sesi.meeting_id` mengelompokkan sesi per grup. `absensi.source_profile_group_id` menahan asal peserta di setiap sesi. Anggota BOR dan petugas BOR memiliki relasi tersendiri. Pada KTB Kelompok aktif, kunci unik turunan berlaku bagi profil yang menjadi anggota atau pengurus aktif. [Migrasi 0008 dan preflight](migrations.md#migrasi-0008-untuk-kelas-bor-qr-dan-batas-ktb).
