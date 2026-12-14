# Katalog aksi server

Inventaris statis semua ekspor fungsi asinkron dari berkas dengan direktif `"use server"`. Next mengikat fungsi ini ke formulir dan komponen pemanggil. Nama fungsi dipakai untuk penelusuran internal. Nomor baris menunjuk deklarasi pada distribusi ini.

BPE mengacu ke peran portal `karyawan`. Panel desktop memeriksa akses kelompok Admin, sedangkan tiap operasi kembali memeriksa peran modul. Hak global `admin` pada pemeriksaan lama merujuk pada Super Admin. Setiap nama peran HR huruf besar mengacu pada `hr_account_directory`. [Matriks izin](../security/permissions.md).

## `src/app/(staff)/login/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `login` · 9 | Publik | email, password, next, entrance | Periksa pembatasan percobaan, sandi, akun aktif. Validasi izin pintu Admin, lalu buat sesi dan arahkan ke tujuan yang diizinkan pada pintu tersebut atau ganti sandi awal. |
| `switchPortal` · 38 | Sesi aktif dengan akses pintu tujuan | entrance, next | Ubah konteks navigasi lalu buka tujuan yang diizinkan. Hak pengguna tetap diperiksa dari sesi. |
| `logoutAdmin` · 55 | Sesi desktop | tanpa parameter | Akhiri sesi dan kembali ke pintu Admin. |
| `logout` · 49 | Sesi saat ini jika ada | tanpa parameter | Hapus sesi yang sesuai dan cookie, lalu arahkan ke login. |

## `src/app/(staff)/wawancara/[id]/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `simpanCatatan` · 10 | Pewawancara yang ditugaskan atau admin | id jadwal, notes, recommendation, selesai, surface | Di desktop, periksa Super Admin. Di HP, periksa pemilik tugas. Ubah rekomendasi, catatan dan status jadwal. |

## `src/app/(user)/daftar-ulang/[token]/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `kirimDU` · 12 | Pemegang token daftar ulang | keadaan formulir, token, filledAt, bidang keluarga dan biodata. Pilihan berulang memakai s.groupIds, i.groupIds, a0.groupIds hingga a3.groupIds | Periksa minimal satu grup aktif dengan tipe yang diperbolehkan untuk biodata orang tersebut. Simpan array ID dalam biodata masing-masing. Konflik isian versi lama, pilihan yang tidak berlaku dan data belum lengkap memerlukan koreksi. Arahkan ke terima-kasih jika berhasil. |

## `src/app/(user)/isi/[token]/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `submitIsian` · 12 | Pemegang token orang tua/referensi | token dan jawaban formulir | Tolak token tidak ditemukan atau sudah terisi. Simpan jawaban individu/referensi dan respons versi. Kembalikan FormState. |

## `src/app/(user)/pendaftaran/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `submitPendaftaran` · 16 | Publik | keputusan, vm opsional, bidang pendaftaran sesuai keputusan, paymentProof opsional | Simpan pendaftaran beserta jawaban versi. Keputusan lanjut membuat isian orang tua, anak dan referensi. File disimpan sebelum transaksi. Kembalikan FormState. |

## `src/app/(user)/visi-misi/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `submitVisiMisi` · 7 | Publik | Bidang versi aktif visi-misi | Validasi, buat baris Visi Misi dan rekam jawaban versi dalam transaksi. Kembalikan FormState. |

## `src/app/admin/absensi/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `buatSesi` · 11 | BPE/admin | title, startsAt, location, sk, notes | Buat sesi absensi calon SK dengan waktu WIB dan arahkan ke detail. |
| `hapusSesi` · 19 | Admin | id sesi | Hapus sesi lalu arahkan ke daftar absensi. |
| `simpanAbsen` · 25 | BPE/admin | sessionId, reg, status hadir dan status awal, surface | Validasi daftar peserta pada sesi, simpan perubahan dalam transaksi dan segarkan tampilan HP/desktop. |

## `src/app/admin/akun/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `buatAkun` · 9 | Super Admin | email, name, password, phone, daftar roles, roleFilter opsional | Buat akun portal dan tautan profil/peran dalam transaksi. Tandai perlu ganti sandi. Duplikasi email dikembalikan melalui redirect. |
| `ubahAkun` · 28 | Super Admin | id akun, daftar roles, password dan roleFilter opsional | Sinkronkan peran, periksa aturan admin terakhir, reset sandi dan sesi jika diminta. |

## `src/app/admin/daftar-ulang/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `buatDU` · 17 | BPE/admin | id pendaftaran | Syarat status diterima. Isi awal data keluarga, abaikan konflik rekaman lama. |
| `aktifkanDU` · 28 | BPE/admin | duId, reviewFamily, reviewedAt, origin | Baca pilihan grup setiap orang dari daftar ulang yang tersimpan. Periksa ulang isian yang ditinjau, status aktif serta tipe grup sesuai orangnya dan status keanggotaan. Panggil activateRegistration dengan ID petugas. Kembalikan hasil ke keluarga terkait pada daftar bila origin bernilai daftar-ulang, atau ke detail pendaftaran. Perbaikan akses akun orang tua memakai reviewFamily bernilai provision-active. |

## `src/app/admin/pendaftaran/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `setStatus` · 17 | BPE/admin | `registrationId` (atau `id` dari formulir lama), `status` | Menerima `diterima`, `ditolak`, dan `diajukan`. Jika pembaruan menemukan baris, segarkan detail, daftar, dan dashboard admin. Aksi juga dapat selesai dengan `undefined` saat validasi menolak input atau baris tidak ditemukan. |
| `jadwalkan` · 30 | BPE/admin | id, scheduledAt, interviewerId, mode, location, meetingLink | Cek akun tersedia melalui interviewerAccess(), simpan jadwal dan relasi identitas. Waktu masukan WIB. |
| `batalkanJadwal` · 43 | BPE/admin | ivId jadwal, id pendaftaran untuk penyegaran | Perbarui status wawancara menjadi batal. |

## `src/app/admin/persembahan/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `simpanPersembahan` · 13 | BPE/admin | profileID, periode, jumlah, status | Validasi UUID/periode, normalkan nominal, upsert komitmen untuk pasangan periode dan profil. |
| `salinPeriodeSebelumnya` · 26 | BPE/admin | periode | Salin komitmen periode sebelumnya, pertahankan data yang sudah ada saat konflik. |

## `src/app/admin/setting/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `tambahSetting` · 10 | Admin | category, label, sorting | Tambahkan pilihan bila kategori dan label terisi. |
| `ubahSetting` · 17 | Admin | id, hapus atau label dan isActive | Hapus pilihan atau perbarui label dan status. |

## `src/app/admin/setting/form/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `buatDraf` · 13 | Admin | code, note opsional | Salin versi aktif beserta seksi dan pertanyaan. Abaikan jika draf telah ada. |
| `ubahPertanyaan` · 36 | Admin | id, code, label, help, sorting, required, isActive, options, optionsFrom | Ubah pertanyaan draf. Untuk bidang terkunci, hanya metadata tertentu dapat diubah. |
| `tambahPertanyaan` · 57 | Admin | sectionId, code, key, type, label, help, options, optionsFrom, required | Tambahkan pertanyaan pada seksi dengan urutan berikutnya. UI memilih draf. Pemeriksaan status terbit tidak ada di aksi ini. |
| `terbitkan` · 74 | Admin | versionId, code | Tandai versi sebagai terbit dan arahkan versi aktif formulir dalam satu transaksi. |
| `hapusDraf` · 86 | Admin | versionId, code | Hapus hanya versi yang belum terbit. |

## `src/hr/actions/admin.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `accountAction` · 13 | SUPERADMIN HR | id profil, name, email, code, department, manager, starts, ends (opsional), roles[], active | Validasi profil, simpan masa kerja, atasan dan peran operasional. `ends` berisi tanggal akhir inklusif. Nilai kosong menghapus tanggal akhir. Payload lama tanpa `ends` mempertahankan tanggal akhir tersimpan. Pertahankan status SUPERADMIN yang ada. |
| `policyAction` · 52 | SUPERADMIN HR | department, year, free, mandatory, expiry, commit | Hitung dampak. Terapkan kebijakan tahunan jika commit=yes. |
| `typeAction` · 79 | SUPERADMIN HR | id, deduction, counting, max, proof, backdate, active, half, two_hours, four_hours, full_day | Simpan durasi yang diizinkan. Jenis aktif membutuhkan minimal satu durasi. Potongan jenis berlaku pada durasi penuh dan setengah hari. Untuk H2/H4, saldo yang dipotong selalu nol. Perbarui aturan jenis cuti, naikkan versi, tulis audit dalam transaksi. |
| `calendarAction` · 130 | SUPERADMIN HR | operation, year, verified atau date, department, name, kind, source | Verifikasi tahun atau upsert tanggal libur. Perubahan hari mencabut status verifikasi dan menaikkan versi kalender. |
| `mandatoryAction` · 187 | SUPERADMIN HR | department, year, key UUID, dates, commit | Pratinjau atau publikasi batch cuti wajib, commit=yes menerapkan perubahan. |

## `src/hr/actions/auth.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `passwordAction` · 9 | Pengguna aktif dengan sesi | old, password | Verifikasi sandi lama, simpan sandi baru berbeda sepanjang 12–256 karakter, cabut seluruh sesi dan hapus cookie. |

## `src/hr/actions/leave.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `previewAction` · 25 | KARYAWAN HR | type, start, end, segment, reason | Validasi durasi yang diizinkan (FULL, AM, PM, H2, H4), kesamaan tanggal pada durasi parsial, satu IZIN aktif per pegawai pada tanggal yang sama, serta alasan. Kembalikan perhitungan, alokasi dan fingerprint melalui Result. |
| `submitAction` · 42 | KARYAWAN HR | masukan preview, key UUID, fingerprint, proof opsional | Periksa masukan dan berkas. Ulangi pemeriksaan bentrok dalam transaksi setelah mengunci baris pegawai, kembalikan ID pada data. |
| `decisionAction` · 90 | Aktor HR berpegawai dan pemilik atau reviewer sah | id, version, action, note | Periksa versi, pemilik, penugasan, status dan alasan. Untuk penarikan langsung oleh pemilik, WITHDRAW memerlukan status PENDING dan menghasilkan WITHDRAWN. Pengajuan pembatalan sesudah disetujui tetap menggunakan CANCEL dan menunggu keputusan. |
| `correctRequestAction` · 125 | Atasan 1 yang ditugaskan dan menyetujui izin bawahan | id, version, typeId, segment, reason, expectedAvailableAfter | Periksa konfigurasi jenis, status, versi dan saldo. Koreksi permohonan yang sama, perbarui pembukuan serta rekap tanggal kejadian, catat riwayat dan beri tahu pegawai. |
| `downloadAction` · 146 | Aktor HR berpegawai yang berhak melihat permohonan | string UUID permohonan | Periksa requestDetail, baca lampiran privat dan kembalikan nama, MIME serta base64 dalam Result. |

## `src/app/portal/absensi-anggota/actions.ts`

| Fungsi dan baris | Izin | Hasil |
|---|---|---|
| `createSessionAction` · 11 | Pengurus aktif | Periksa grup, tanggal WIB, jenis dan hitungan sesi. Bekukan kebijakan efektif, peserta dan hubungan keluarga. Tolak kelas anak tanpa peserta anak. |
| `saveEntriesAction` · 27 | Pengurus aktif | Periksa penugasan, sesi, versi anak atau peserta, nama dan konflik tamu. Simpan perubahan kehadiran dan penambahan, penggantian atau penghapusan tamu dalam satu transaksi. |

## `src/app/admin/pengaturan/actions.ts`

| Fungsi dan baris | Izin | Hasil |
|---|---|---|
| `saveReason` · 13 | Super Admin | Tambah atau ubah label, urutan dan status alasan. |
| `saveWaTemplate` · 38 | Super Admin | Validasi dan simpan teks per tindakan WhatsApp. |

## `src/app/admin/group/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `submitChange` · 7 | BPE/Super Admin, dibatasi kembali menurut jenis tindakan | action, ID grup/tipe/profil/tujuan, nama, status, alasan, active, endOfficer, confirmLast | Mutasi dan riwayat dalam transaksi. Untuk setAttendancePolicy, wajib Super Admin, ID tipe, versi, kelas serta mode peserta. Periksa lagi hak, kombinasi dan versi sebelum menyimpan. |

Direktori `/admin/keluarga` dan filter peran pada `/admin/akun` hanya membaca data halaman. Mutasi `buatAkun` dan `ubahAkun` tetap memerlukan Super Admin. Di katalog, tindakan `setGroupActive` dan `setTypeActive` memperbarui status dan histori tanpa menghapus baris atau memindahkan relasi. [Izin dan dampak tiap tindakan](../modules/group.md).

## `src/app/profil/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `saveProfile` · 9 | Akun bersesi aktif, sandi awal diganti, profil tertaut | Biodata yang disetujui, revisi, foto opsional | Simpan profil sendiri dan nama tampilan akun dalam satu transaksi. Kolom lain dan formulir kedaluwarsa ditolak. |

## `src/app/admin/group/tipe/rekonsiliasi/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `confirmCompanions` · 9 | Super Admin | groupId, fingerprint, confirm | Periksa centang, grup dan kesesuaian pratinjau, tulis penugasan yang disetujui beserta histori dalam transaksi. Jika data berubah, operator meninjau ulang. |

## `src/app/admin/bor/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `editBor` · 7 | Super Admin | action, classId, targetId, name, previous, requestId menurut tindakan | Buat, ubah, arsipkan, pulihkan kelas atau kelola peserta serta petugas. Layanan memeriksa ulang peran dan kelayakan relasi sumber. |

## `src/app/portal/bor/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `startBor` · 7 | Super Admin atau petugas kelas yang masih memenuhi penugasan | classId, requestId, date, count, title, counted | Bekukan peserta pada sesi tiap grup asal. Kembalikan pertemuan atau arahkan pengurus memeriksa kembali pilihan. |
| `recordBor` · 20 | Super Admin atau petugas kelas yang masih memenuhi penugasan | meetingId dan perubahan berversi | Validasi sesi, relasi, profil dan versi. Simpan baris terpilih tanpa mengubah grup lain. |

## `src/app/admin/pertemuan/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `cancelMeetingAction` · 7 | Super Admin | jenis, id, reason, confirm, stamp | Bandingkan pratinjau, batalkan objek yang diperiksa beserta sesi terkait, lalu tulis audit. |

## `src/app/admin/pertemuan/qr/actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `submitQr` · 9 | Super Admin | identitas permintaan, judul, tanggal dan jam WIB, grup atau tipe, dihitung | Bentuk pertemuan dan sesi grup dengan roster awal. Tolak cakupan yang tidak memenuhi aturan. |

## `src/app/portal/absensi-anggota/qr-actions.ts`

| Fungsi dan baris | Izin | Masukan | Hasil dan kondisi |
|---|---|---|---|
| `checkInQrAction` · 7 | Akun portal aktif dengan profil peserta | muatan QR yang dibaca pada perangkat | Periksa profil dan cakupan, waktu, pembatalan serta status sebelumnya. Kehadiran hanya untuk profil autentikasi. |
