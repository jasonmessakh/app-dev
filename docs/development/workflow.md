# Mengembangkan modul Eunike

Gunakan prosedur ini saat menambah fitur atau memperluas modul. Catat hasil pengamatan pada dokumen modul yang bersangkutan. Matriks uji pada dokumen yayasan dapat dipakai untuk menyiapkan UAT.

| Tahap | Tindakan | Hasil yang dapat diperiksa |
|---|---|---|
| 1. Telusuri kebutuhan | Baca AGENTS.md root dan lingkup jalur terkait, riwayat checkpoint dan deskripsi modul. Tulis kebutuhan baru dengan aktor, pemicu, data, keluaran dan kriteria penerimaan. | Daftar kemampuan yang sudah ada dan selisih terhadap kebutuhan. |
| 2. Telusuri implementasi | Ikuti rute dari menu ke page, guard, action atau HTTP handler, layanan, tabel, file atau integrasi. Cari semua pemanggil, termasuk ekspor, seed dan test. | Daftar berkas dan fungsi pemilik tiap operasi, relasi aktual beserta kolom ID. |
| 3. Rancang perubahan | Tentukan mutasi, akses per aktor/objek, validasi, pemulihan saat gagal, serta kontrak yang dipakai modul lain. Tentukan shell, keadaan kosong, galat dan sukses. | Rencana singkat, dampak migrasi, kompatibilitas data lama, serta keputusan produk yang masih terbuka. |
| 4. Implementasikan | Pertahankan App Router, pembagian kode dan tipe sesuai domain. Gunakan layanan dan komponen yang sudah tersedia. Tambahkan pemeriksaan akses dalam operasi server. | Perubahan terfokus dan dapat ditinjau. |
| 5. Buktikan hasil | Jalankan pemeriksaan tipe, tes yang menyentuh modul terdampak, build bila aplikasi berubah dan UAT alur penting. Coba permintaan ulang, kegagalan parsial, batas akses dan data sebelum perubahan bila relevan. | Perintah, lingkungan, hasil aktual, kasus gagal dan yang masih menunggu. |
| 6. Tutup pekerjaan | Perbarui dokumen sesuai [matriks perubahan](documentation-sync.md), status tiap fitur, keputusan perubahan dan changelog. Catat kondisi DB uji dan langkah pemulihan. | Ringkasan perubahan dan bukti yang dapat diulang, dengan batas hasil teknis dan UAT. |

Untuk tugas tampilan Admin, tentukan pola layar melalui [pedoman UI/UX Admin](../ui-ux/Pedoman_UI_UX_Admin.md). Pada penutupan, catat keadaan normal, hover, fokus, halaman kosong, data panjang dan hasil di layar sempit.

## Contoh keputusan untuk permintaan Attendance

Di /admin/absensi, petugas BPE membuat sesi, mencatat kehadiran pasangan calon SK dan mengekspor CSV. Fungsi simpanAbsen menggunakan pasangan kunci sessionId dan registrationSKID. Baris di attendance_record merujuk registration_sk, sedangkan recordedBy menunjuk akun petugas. Verifikasi di src/app/admin/absensi/actions.ts, src/db/schema-admin.ts dan src/app/admin/absensi/export/route.ts.

Untuk kehadiran **anggota yang sudah aktif**, mulai dari [Absensi Anggota SK](../modules/absensi-anggota.md). Pengurus membuka sesi per grup di `/portal/absensi-anggota`. Peserta sesi mengikuti profil anggota. Layanan pengurus berada di `src/lib/member-attendance.ts` dan laporan semester Admin di `src/member-attendance/`. Periksa juga [Manajemen Grup](../modules/group.md) ketika perubahan menyangkut keanggotaan atau penugasan pengurus.

Jika kebutuhan menyangkut **pegawai**, identifikasi pegawai melalui hr_employee.profile_id dan periksa penempatan serta relasi atasan yang berlaku untuk kasus yang diminta. Telusuri src/hr/auth.ts dan /admin/akun. Minta arti hari kerja, jam masuk/pulang, otorisasi koreksi, dan bentuk keluaran hanya bila informasi itu diperlukan untuk fitur yang diminta. Periksa rute dan skema sebelum menyatakan ada payroll. Dalam sumber awal, antarmuka payroll operasional belum teridentifikasi. Integrasi payroll memerlukan kontrak penerima dan keputusan pemilik. Tentukan apakah “dashboard” berarti beranda admin, portal staf, atau ringkasan HR yang sudah ada.

Pisahkan kriteria penerimaan calon SK dari kehadiran pegawai. Contoh kriteria baru yang dapat diusulkan adalah “seorang atasan melihat rekap untuk pegawai dalam lingkup penugasannya”; beri label PROPOSED sampai pemilik menetapkan cakupannya. Setelah ada mandat implementasi, telusuri konsumen berkas ekspor yang sudah ada, pertahankan data kehadiran keluarga, dan uji hak lihat rekap saat penugasan berubah.

## Catatan bukti

| Label | Pemakaian |
|---|---|
| CONFIRMED | Temuan didukung berkas/simbol atau observasi yang dapat diperiksa. Catat apakah bukti berupa pembacaan sumber atau eksekusi. |
| INFERRED | Interpretasi dari bukti tidak langsung. Catat dasar dan cara memverifikasinya. |
| PROPOSED | Pilihan desain, kontrol atau kriteria baru yang menunggu implementasi. |
| UNKNOWN | Bukti untuk menjawab pertanyaan belum tersedia. Sebutkan yang sudah diperiksa. |
| NEEDS_CONFIRMATION | Keputusan bisnis atau persetujuan operasional ada pada pemilik. Sebutkan dampaknya bagi pekerjaan. |

Gunakan IMPLEMENTED_VERIFIED untuk perilaku dengan bukti eksekusi yang disebutkan, IMPLEMENTED_UNVERIFIED untuk implementasi yang baru dibaca, PARTIALLY_IMPLEMENTED untuk sebagian alur, PLACEHOLDER untuk permukaan pengganti, dan NOT_IMPLEMENTED untuk kebutuhan dengan ruang lingkup pencarian yang jelas. Pakai BROKEN bila ada kegagalan teramati yang terkait perilaku tersebut, DEPRECATED bila terdapat keputusan penghentian, atau UNKNOWN bila materi belum cukup. Nyatakan versi, lingkungan dan aktor untuk menentukan cakupan bukti.

## Memulai dokumen modul

Jalankan `node scripts/scaffold-module.mjs nama-modul` di root untuk menghasilkan draf di docs/modules yang dapat ditinjau. Gunakan dokumen yang sudah ada untuk pekerjaan perluasan. Skrip menolak nama yang mengandung pemisah direktori dan berkas yang telah ada. Draf menandai fakta yang belum diketahui dan menyisakan pemilihan rute, tabel serta izin sampai kebutuhan ditelusuri.

## Riwayat kerja dan pemulihan

Untuk pekerjaan lintas sesi, perbarui checkpoint dengan tanggal, versi sumber atau commit bila tersedia, lingkup, bukti terakhir, perubahan yang telah dilakukan, hambatan, dan langkah uji berikutnya. Pada checkout Git, periksa `git status --short`, diff dan `git diff --check`, termasuk staged diff bila ada. Tautkan perubahan dan uji terkait dalam satu rangkaian commit yang dapat ditinjau. Perintah push dan deployment hanya dipakai dalam mandat eksplisit untuk tujuan yang ditentukan.

## Inventaris skill di dalam proyek

| Skill | Kapan digunakan |
|---|---|
| [analyze-project](../../.agents/skills/analyze-project/SKILL.md) | Menganalisis sumber Eunike saat diminta memetakan modul, dependensi, alur aktif atau perbedaan antarversi. |
| [audit-security](../../.agents/skills/audit-security/SKILL.md) | Meninjau secara defensif autentikasi, otorisasi, kerahasiaan data dan batas penyimpanan dalam sumber Eunike. |
| [debug-application](../../.agents/skills/debug-application/SKILL.md) | Mendiagnosis kegagalan build, login, akses modul, data atau alur bisnis Eunike dari bukti yang dapat diulang. |
| [design-ui-ux](../../.agents/skills/design-ui-ux/SKILL.md) | Menyesuaikan tata letak, sistem visual, interaksi dan aksesibilitas Eunike lintas portal keluarga serta staf. |
| [develop-api](../../.agents/skills/develop-api/SKILL.md) | Merawat kontrak HTTP, unduhan CSV, dan antarmuka server actions di aplikasi Eunike. |
| [develop-backend](../../.agents/skills/develop-backend/SKILL.md) | Menerapkan aturan bisnis server Eunike pada server actions, kueri, transaksi, penyimpanan atau layanan domain. |
| [develop-frontend](../../.agents/skills/develop-frontend/SKILL.md) | Mengubah halaman atau komponen React/Next Eunike, termasuk formulir, navigation dan state interaksi. |
| [develop-module](../../.agents/skills/develop-module/SKILL.md) | Mengembangkan atau memperluas modul Eunike dengan memetakan rute, tabel, izin dan integrasi yang sudah tersedia. |
| [manage-database](../../.agents/skills/manage-database/SKILL.md) | Meninjau dan mengubah skema PostgreSQL, migrasi Drizzle, data referensi atau view HR pada Eunike. |
| [sync-documentation](../../.agents/skills/sync-documentation/SKILL.md) | Menyinkronkan dokumentasi modul, data, API, izin dan antarmuka setelah perubahan kode atau koreksi temuan. |
| [test-application](../../.agents/skills/test-application/SKILL.md) | Memilih dan menjalankan pemeriksaan tipe, unit, integrasi dan regresi untuk perubahan Eunike. |
| [verify-release](../../.agents/skills/verify-release/SKILL.md) | Memverifikasi kesiapan paket atau rilis lokal Eunike, termasuk build standalone, dependensi, DB dan deployment readiness. |

Untuk modul yang mengelola jadwal, isi bagian integrasi kalender dalam [template modul](../../templates/module.md) sejak tahap pemetaan. Daftarkan sumber dan cakupan izin, lalu buktikan perubahan jadwal tercermin di Home, kalender pribadi dan kalender Admin yang berwenang.
