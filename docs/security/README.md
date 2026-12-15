# Keamanan, sesi dan audit

## Siklus sesi

1. `src/app/(staff)/login/actions.ts` menormalisasi email. `login_limit` membatasi sepuluh percobaan per email dalam jendela lima belas menit. Login sukses menghapus penghitung. Kesalahan sandi dan akun yang tidak valid memakai pesan umum. `portalDestination` membatasi tujuan kembali ke jalur lokal di ruang kerja yang dipilih. Akses Admin juga memerlukan `canUseAdminPortal`.
2. `src/lib/password.ts` membuat salt acak 16 byte, menghasilkan hash scrypt 64 byte dan membandingkan hash dengan `timingSafeEqual` setelah pemeriksaan panjang. Pada aktivasi orang tua baru, tanggal lahir individu berformat MM-DD-YYYY menjadi sandi sementara yang wajib diganti. Untuk orang tua yang mempunyai akun aktif dan cocok, pertahankan sandi dan penugasan yang lama. Lihat [aktivasi](../modules/aktivasi.md). Akun portal yang dibuat atau direset lewat panel admin memakai sandi awal minimal 8 karakter dan diberi kewajiban ganti sandi.
3. `src/lib/auth.ts` menerbitkan token acak 32 byte. Hash SHA-256 token disimpan di `auth_session`, sedangkan cookie `eunike_session` menyimpan token, berlaku 30 hari, path /, HttpOnly, SameSite=Lax, dan Secure bila NODE_ENV=production. Pembacaan sesi memeriksa waktu kedaluwarsa dan status akun aktif. Cookie eunike_portal mengingat tampilan/pintu yang dipilih. Peran yang diizinkan tetap diambil dari basis data.
4. Guard halaman dan aksi merujuk peran terkini dari DB. `requireRole` dapat meneruskan ke login, penggantian kata sandi atau pesan penolakan. Untuk HR, `actorFromSession`, `pageUser`, `requireUser` dan layanan domain membatasi pelaku dan objek. [Matriks izin](permissions.md).
5. `src/hr/actions/auth.ts` meminta sandi lama dan sandi baru yang berbeda, sepanjang 12–256 karakter. Penggantian sandi menghapus seluruh sesi akun dalam transaksi dan cookie pada browser. Logout biasa menghapus satu sesi dan cookie yang bersangkutan.

Nilai peran, email pengguna, data keluarga dan token tidak diperlukan dalam dokumentasi kasus uji. Gunakan akun dan keluarga sintetis. `better-auth` tercantum sebagai dependensi. Jalur sign-in yang dianalisis menggunakan sesi implementasi lokal di atas.

## Penyimpanan, enkripsi dan batas akses

Bukti cuti pada `src/hr/proof-storage.ts` memakai kunci acak, root `HR_PROOF_DIR`, pembuatan direktori dengan mode 0700 dan berkas mode 0600. `submitAction` membatasi 5 MiB dan memeriksa signature PDF/JPEG/PNG. `downloadAction` menyertakan pemeriksaan `requestDetail` sebelum membaca bytes. Bukti bayar SK pada `src/lib/storage.ts` memakai `UPLOAD_DIR`, jenis MIME yang diizinkan dan batas 5 MiB. Nama dan operasi baca berbeda antara penyimpanan SK dan HR. `next.config.ts` menetapkan batas badan Server Actions sebesar 6mb.

Skema dan volume menentukan penempatan data. Pengaturan izin deployment, penghapusan berkala, enkripsi disk dan pengelolaan cadangan perlu bukti dari operator. Jangan memasukkan cookie, token undangan, pesan WhatsApp keluarga, isi file privat, DSN atau kredensial saat mengirim log diagnostik.

## Jejak perubahan

| Bukti | Yang tercatat di source |
|---|---|
| `src/hr/leave-service.ts` dan `src/db/schema-core.ts` | Tabel `audit_log` menyimpan UUID, modul, aktor, operasi, ID entitas, detail JSON dan waktu. Helper `audit` memasukkan modul HR, pelaku dan entity_id. Pengajuan menulis REQUEST_SUBMITTED. Keputusan menulis nama transisi serta status awal/akhir. |
| `src/hr/admin-service.ts`, `src/hr/actions/admin.ts` | Konfigurasi akun/pegawai, kebijakan, cuti wajib, jenis cuti dan kalender menghasilkan event terpilih. Halaman audit pengaturan mengambil maksimum 100 event konfigurasi HR terbaru. |
| `src/hr/leave-service.ts` | Keputusan dicatat bersama perubahan status/saldo. Notifikasi pengguna tersimpan terpisah dari audit. |
| `src/app/admin/absensi/actions.ts`, `src/lib/sk-activation.ts` | Aktor untuk pencatatan kehadiran dan aktivasi daftar ulang terletak pada rekaman domain masing-masing. Kolom tersebut tidak memberi riwayat lengkap setiap revisi. |
| `src/hr/actions/common.ts`, aksi Visi Misi dan pendaftaran | Kesalahan infrastruktur HR mencatat nama kelas kesalahan. Beberapa jalur SK mencetak objek kesalahan utuh. Pengumpulan terpusat dan kebijakan retensi log deployment belum dapat ditentukan dari source. |

## Verifikasi lanjutan pada lingkungan uji

- Gunakan fixture terpisah untuk pengguna tanpa sesi, pengguna dengan sandi awal, BPE, admin, pewawancara yang ditugaskan dan yang tidak, HRD, KARYAWAN, ATASAN_1 dan ATASAN_2. Uji halaman dan aksi dari UI normal.
- Periksa bahwa BPE bisa mencatat kehadiran, hanya admin bisa menghapus sesi, dan pewawancara hanya dapat membuka catatan penugasannya.
- Periksa keputusan cuti untuk pemilik, atasan penanggung jawab dan HRD, termasuk versi usang, larangan menyetujui sendiri, lampiran privat, dan pencatatan status.
- Periksa ganti sandi, logout dan penonaktifan melalui akun uji. Rekam hasil tindakan dan pesan, tanpa menyimpan token.
- Lacak status pengujian aktual di laporan baseline/validasi. Daftar ini adalah kriteria verifikasi. [Temuan dan usulan perbaikan](../01-project-audit/original-security-analysis.md).

## Akses dan audit pertemuan BOR/QR

Halaman dan tindakan pengaturan serta pembatalan memeriksa Super Admin. Layanan BOR memeriksa kelas aktif, penugasan petugas serta peran pengurus pada grup sumber yang aktif. Pemindaian memakai identitas akun yang sedang masuk, jendela pertemuan, pembatalan dan baris roster dengan relasi aktif. `audit_log` merekam tindakan pembatalan `batalkan_pertemuan` beserta alasan dan ringkasan dampak. Simpan bukti pengujian menggunakan data sintetis dan hindari menyertakan nilai QR yang masih berlaku. [Matriks izin](permissions.md) · [Penerimaan lintas peran](../qa/bor-pertemuan-qr.md).

## Pengajuan Member dan sandi awal SK

Gunakan `memberHousehold` dan `ownsApplication` untuk setiap operasi bersama. Penerima undangan orang tua diverifikasi secara terpisah. Tolak hubungan ambigu, profil anak, akun dengan sandi awal yang belum diganti dan permintaan keluarga lain. Sesi portal tidak menyimpan draf formulir keluarga di localStorage. Jangan menampilkan token, jawaban pribadi atau rekomendasi pewawancara di riwayat.

Tanggal lahir mudah ditebak. Ganti sandi pada login pertama dan pertahankan pembatasan percobaan login. Jangan mengirim tanggal lahir atau sandi melalui pesan dan log. Sebelum produksi, pertimbangkan aktivasi sekali pakai yang dibatasi waktu. Akun lama tidak diubah oleh pendaftaran anak tambahan. [Bukti Tahap 0](../qa/tahap-0.md).
