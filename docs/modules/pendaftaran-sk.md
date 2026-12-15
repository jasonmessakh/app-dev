# Pendaftaran Sahabat Kristus

## Pendaftaran Anak untuk keluarga lama

Dari **Member → Pendaftaran Anak** (`/portal/pendaftaran-anak`), pilih periode, kirim Visi Misi dan lanjutkan pada kartu pengajuan itu. Satu keluarga hanya dapat mengirim sekali per periode. Pengirim pertama menjadi pengaju. Pasangan melihat proses dan menjawab undangan individunya sendiri. BPE membagikan tautan portal untuk Member dan tautan pribadi untuk penerima lain.

Pilih Ya pada semua anak yang didaftarkan. Saudara bertanda Tidak tetap tersimpan di formulir. Tanggal lahir berfungsi sebagai bagian dari identitas. Keterangan belum berusia lima tahun tidak memicu hitungan umur atau penolakan. Detail keputusan, termasuk catatan pengembangan dan bahan diskusi, ada pada [Tahap 0](../qa/tahap-0.md).

Pengujian alur Member tercatat di [hasil uji Tahap 0](../qa/tahap-0.md). Skenario di bawah yang belum memiliki bukti eksekusi tetap perlu diuji oleh tim penerima.

Pada Compose standar, alamat publik untuk tautan SK mengikuti `APP_URL`. Nilai bawaan untuk uji lokal adalah `http://localhost:3003`. [Konfigurasi operasional](../operations/runbook.md).

Keluarga mengikuti Visi Misi dan menyampaikan keputusan. BPE menindaklanjuti permohonan sampai keputusan penerimaan.

| Area | Implementasi dalam snapshot |
|---|---|
| Antarmuka | Keluarga lama membuka `/portal/pendaftaran-anak`. Keluarga baru membuka `/visi-misi`, `/pendaftaran`, `/isi/[token]` dan halaman terima kasih. BPE memakai `/admin/visi-misi`, `/admin/pendaftaran` dan detail per ID. `FormRenderer` menangani pertanyaan, pesan validasi dan draf perangkat. |
| Izin | Beranda keluarga menawarkan Visi Misi dan pendaftaran tanpa akun serta tautan masuk Member, Staff dan Admin. Jika sesi sudah aktif, layout membuka beranda pintu yang dipilih atau meminta perubahan sandi awal. Dashboard, Visi Misi serta daftar dan detail registrasi memeriksa kewenangan Admin BPE atau Super Admin di server sebelum membaca data. Pengaju Member harus memiliki sesi dan relasi keluarga yang sesuai. Isian individu Member memeriksa identitas penerima. Isian publik dan referensi memakai token masing-masing. |
| Data | visi_misi, registration_sk, registration_sk_parents, registration_sk_children, registration_sk_reference, setting, form dan tabel respons. Data calon tersimpan di tabel pendaftaran. Tahap aktivasi daftar ulang menghubungkannya ke profil keluarga yang dibuat atau ditemukan kembali. |
| Kontrak dan integrasi | Server Actions submitVisiMisi, submitPendaftaran, submitIsian, setStatus. loadForm memilih versi aktif atau definisi kode. APP_URL dan waLink menyiapkan tautan tindak lanjut bagi petugas. saveUpload menulis berkas ke UPLOAD_DIR. |
| Laporan | Dashboard /admin mengelompokkan status, SK tujuan, rekomendasi wawancara dan kelengkapan formulir. GET /admin/export menyusun CSV dari Visi Misi, registrasi serta relasinya. |

## Alur dan aturan bisnis

1. Visi Misi menyimpan baris operasional dan, bila ada versi aktif, jawaban per pertanyaan dalam transaksi yang sama. ID Visi Misi di tautan pendaftaran mengisi ulang data keluarga. Parameter tautan lama juga dikenali.
2. Keputusan lanjut menyimpan satu baris untuk setiap orang tua yang dicantumkan, maksimal empat anak dan tiga referensi. Minimal satu anak harus bertanda Ya. Menunda atau berhenti menyimpan keputusan tanpa membuat baris lanjutan.
3. Undangan individu Member membutuhkan sesi penerima yang benar. Penerima publik dan referensi mengisi lewat token unik. Kiriman berulang tidak menambah jawaban. Petugas dapat menjadwalkan wawancara dan mencatat keputusan.
4. Setelah keputusan diterima, BPE membuat daftar ulang. Pengaju Member hanya melengkapi anak bertanda Ya. Keluarga baru juga memilih grup pribadi orang tua. BPE meninjau dan mengaktifkan melalui Daftar Ulang atau detail pendaftaran. [Panduan aktivasi](aktivasi.md).

## Verifikasi keputusan BPE

Pada detail pendaftaran, **Terima** menyimpan `diterima`, **Tolak** menyimpan `ditolak`, dan **Reset** mengembalikan status ke `diajukan`. Cocokkan label di Ringkasan dan Keputusan setelah memuat ulang. Buka daftar dengan filter status yang sama dan periksa baris pasangan tersebut. Respons Server Action di panel Network dapat berisi `$undefined` pada pembaruan yang berhasil maupun pada tindakan yang terhenti sebelum menulis.

Tes browser `npm run test:sk:decision` memerlukan aplikasi lokal dan PostgreSQL lokal pada database terpisah berakhiran `_test`. Tes memvalidasi hasil SQL dan halaman untuk JavaScript aktif maupun nonaktif, field lama `id`, dan penolakan setelah izin BPE dicabut. Jangan arahkan tes ke database demo berisi data.

## Skenario penerimaan

- Kirim satu formulir untuk setiap keputusan dan periksa baris anak, orang tua serta keterkaitan Visi Misi. Gunakan data sintetis.
- Buka detail dari CSV/dashboard dan bandingkan jumlah formulir terisi dengan data sumber. Periksa status setelah pengiriman token kedua kali.
- Jalankan tests/demo/fixtures.integration.ts pada fixture yang telah disiapkan untuk memeriksa hubungan data. Uji pengisian via peramban terpisah dari pengujian fixture.

## Batas dan keputusan terbuka

- Tautan berkas pembayaran pada detail mengarah ke /api/files/…. Route Handler yang cocok tidak ditemukan di src/app. Akses melalui infrastruktur tambahan adalah UNKNOWN.
- WhatsApp membutuhkan tindakan petugas. Keberhasilan pengiriman ke perangkat pengguna adalah UNKNOWN. Pengiriman bersamaan dari token yang sama perlu uji tambahan karena penyimpanan respons tidak memeriksa jumlah baris pembaruan.

## Sumber implementasi

- `src/app/(user)/pendaftaran/actions.ts`
- `src/app/(user)/visi-misi/actions.ts`
- `src/app/(user)/isi/[token]/actions.ts`
- `src/app/admin/pendaftaran/actions.ts`
- `tests/sk/decision.browser.ts`
- `src/app/admin/pendaftaran/[id]/page.tsx`
- `src/app/admin/export/route.ts`
- `src/components/form-renderer.tsx`
- `src/lib/wa.ts`

## Bukti pada clone

**IMPLEMENTED_VERIFIED untuk skenario berikut.** Pengiriman Visi Misi, lanjut, tunda, berhenti, isian orang tua dan referensi, serta penyimpanan baris turunannya lulus melalui Chromium dan PostgreSQL. Bukti pembayaran dengan unggahan dan seluruh variasi formulir memerlukan uji tambahan. [Bukti eksekusi](../qa/public-workflow.md).

Super Admin menyunting template WhatsApp per tindakan pada /admin/pengaturan. Sisipkan variabel sesuai template dan periksa pratinjau sebelum menyimpan. Petugas membuka tautan WhatsApp untuk memeriksa penerima serta mengirim pesan.

## Pengurutan pada halaman Admin

Visi Misi mengurutkan seluruh hasil yang cocok sebelum menampilkan maksimal 500 baris. Pendaftaran SK mengurutkan hasil sebelum membaginya menjadi halaman berisi maksimal 50 pendaftaran. Klik judul kolom untuk mengurutkan. Dua panah menunjukkan kolom yang dapat dipilih, dan panah biru menandai arah aktif. Tautan **Detail** berbingkai tipis membuka pendaftaran pasangan pada baris itu. Kolom gabungan Ayah/Ibu dan Pasangan mengurutkan nama pertama lalu nama kedua. Filter status tetap berlaku. Di rincian tersedia urutan daftar anak, penerima tautan, riwayat wawancara dan kehadiran. Tabel lima wawancara terdekat pada Dashboard dapat diurutkan dalam lima jadwal terpilih. Ekspor CSV tetap memakai urutan laporan.

## Latihan operator dengan data 2027

Sepuluh pendaftaran fiktif mencakup keluarga yang menunda, berhenti, melengkapi isian, mengikuti wawancara dan diterima. Dua keluarga dapat melanjutkan latihan aktivasi. Pendaftaran 09 masih menunggu keluarga mengisi daftar ulang. Pendaftaran 10 sudah terisi dan akan mencocokkan orang tua dengan keluarga lama.

Pada basis latihan berakhiran `_demo` atau `_test`, aktivasi membuat akun orang tua dengan sandi awal latihan untuk email `sk09.ayah`, `sk09.ibu`, `sk10.ayah` dan `sk10.ibu` pada domain `demo.eunike.test`, sesuai nomor pendaftarannya. Masuk melalui `/masuk/member` setelah BPE mengaktifkan keluarga, lalu ganti sandi. Lihat [panduan akun demo](../DEMO_TESTING_2027.md).

Untuk latihan absensi calon SK, buka **Pendaftaran SK → Absensi**. Tujuh sesi memuat daftar hadir lengkap untuk tujuh pendaftaran yang memenuhi syarat. Sesi kedelapan memiliki tiga catatan, sedangkan dua sesi terakhir tersedia untuk latihan pencatatan dari awal. Bandingkan 52 catatan awal tersebut dengan CSV sebelum menyimpan perubahan latihan.

## Pelaporan admin

Daftar menampilkan 50 pendaftaran per halaman. Pilih status untuk kembali ke halaman pertama. Unduh CSV sesuai filter mencakup semua halaman pada status aktif. Untuk menyertakan Visi Misi yang belum memiliki pendaftaran, gunakan tautan rekap lengkap di bawah tabel.

## Tampilan Admin, Desember 2026

Nama pasangan pada wawancara terdekat di Dasbor SK membuka objek melalui pola tautan nama. Di Visi Misi, tindakan WhatsApp dan Pendaftaran menggunakan kontrol terpisah. Pada daftar Pendaftaran, periksa cakupan masing-masing unduhan sebelum mengekspor. Di detail, tautan lampiran serta tindakan tindak lanjut harus dapat ditelusuri dengan keyboard.

## Sumber dan verifikasi Tahap 0

`src/lib/sk-household.ts` memeriksa keluarga dan pengaju. `src/lib/sk-progress.ts` menyusun status, sedangkan `src/lib/sk-children.ts` memeriksa pilihan setiap anak. Jalankan `npm run test:sk:db` dan `npm run test:sk:household-ui`. Formulir Member tidak menyimpan draf pribadi di localStorage.
