# HR Cuti, Sakit, dan Izin

Bagian **Skenario penerimaan** berisi cara menguji. Hasil pengujian rekap pada rilis ini dan bukti historis untuk alur cuti dicatat terpisah di bawah.

Pegawai memeriksa hari efektif dan saldo, mengirim pengajuan dan mengikuti keputusannya. Atasan dan HRD memiliki antrean pemeriksaan.

| Area | Implementasi dalam snapshot |
|---|---|
| Antarmuka | /hr untuk ringkasan pribadi, /hr/new untuk RequestForm, /hr/requests dan detail, /hr/approval untuk antrean HP Atasan 1 dan HRD, /admin/hrd untuk antrean dan laporan desktop. Tautan lama /hr/hrd meneruskan pengguna ke ruang desktop. Komponen HrReport membuat rekap bulanan dan mengunduh Excel dari peramban. |
| Izin | Aktor berasal dari sesi dan hr_account_directory. KARYAWAN mengajukan. ATASAN_1 yang ditunjuk atau HRD dapat menilai pengajuan orang lain. Akses detail/lampiran diperiksa terhadap pemilik atau pemeriksa. SUPERADMIN sendiri tidak memberikan hak HRD. |
| Data | hr_request, hr_request_day, hr_attachment, hr_decision, hr_allocation, hr_leave_ledger, hr_entitlement, hr_balance, hr_request_correction dan hr_correction_charge. Tersedia konfigurasi jenis, penempatan, kalender, garis pelaporan. notification memakai user_id penerima, audit_log memakai ID aktor/profil. |
| Layanan | previewAction, submitAction, decisionAction, correctRequestAction dan downloadAction. HR_PROOF_DIR menyimpan berkas privat PDF/JPG/PNG dan server memeriksa signature serta ukuran maksimal 5 MiB. Integrasi akses data memakai pool PostgreSQL. |

## Alur dan aturan bisnis

1. Pratinjau memeriksa masa kerja, jenis aktif, versi kalender terverifikasi, unit pada tiap tanggal, batas hari, bentrok segmen serta kebutuhan bukti. Jika pengajuan memotong saldo, sistem memakai saldo FREE yang lebih dahulu kedaluwarsa. Durasi 2 dan 4 jam selalu memiliki potongan nol.
2. Pengiriman menyertakan fingerprint pratinjau dan kunci idempotensi. Jika tidak ada atasan aktif yang sesuai, layanan memeriksa ketersediaan HRD lain sebelum menerima permohonan.
3. PENDING dapat menjadi WITHDRAWN oleh pemilik atau APPROVED/REJECTED oleh penilai. Persetujuan memeriksa versi aturan dan kalender, lalu mencatat pemakaian serta hari kerja yang disetujui. Pemohon tidak dapat menyetujui sendiri.
4. Pengajuan PERSONAL yang disetujui dan belum lewat tanggal mulainya dapat menjadi CANCEL_REQUESTED. Persetujuan pembatalan mengembalikan saldo atau mengalokasikannya ke kedaluwarsa; penolakan mengembalikan status APPROVED. Layanan memeriksa versi permohonan agar keputusan lama tidak menimpa keputusan terbaru.
5. HRD memilih tahun laporan. Daftar pegawai bersumber dari master kepegawaian. Rekap dan Excel menghitung hari efektif sesuai filter departemen dan kategori.

## Durasi dan tanggal pengajuan

Pilih jenis permohonan, lalu durasi yang tersedia. Untuk setengah hari pagi/siang, 2 jam, atau 4 jam, pegawai mengisi satu tanggal dan server memeriksa kesamaan tanggal awal dan akhir. Pilihan sehari penuh membuka tanggal mulai dan tanggal selesai. Batas durasi, kalender kerja, masa kerja dan bukti tetap mengikuti jenis pengajuan.

Satu pegawai dapat mempunyai satu izin aktif per tanggal yang dicakup izin. Pemeriksaan mencakup seluruh jenis dalam kategori IZIN, termasuk izin yang diajukan pagi serta izin sore. Status Menunggu, Disetujui, atau Pembatalan diajukan masih mengunci tanggal. Setelah izin Ditolak, Ditarik atau Dibatalkan, pengajuan baru diperbolehkan jika syarat lainnya terpenuhi.

| Durasi pada detail | Potongan saldo bebas | Kontribusi per hari kerja ke rekap setelah disetujui |
|---|---|---:|
| 2 jam atau 4 jam | 0 untuk semua jenis | 1 |
| Setengah hari pagi atau siang | 0 jika jenis tanpa potongan | 1 |
| Setengah hari pagi atau siang | 0,5 jika jenis memotong saldo | 0,5 |
| Sehari penuh | Sesuai aturan potongan jenis dan tanggal yang dihitung | 1 |

## Layanan HR di HP

1. Di Home Member atau Staff, pilih **Cuti** pada bagian Staf. Bagian Staf tampil bagi profil yang memiliki peran Karyawan HR. Tombol **Beranda** kembali ke Home.
2. Buka rincian saldo untuk melihat hak dan mutasi buku besar. **Sisa cuti yang bisa diajukan** menjumlahkan saldo bebas pada tahun berjalan dan tahun sebelumnya yang masih berlaku hari ini. Hak tahun berjalan adalah jumlah pemberian dan penyesuaian untuk tahun hak tersebut. Cadangan dan kekurangan saldo akibat koreksi sudah memengaruhi sisa tersedia. Hari wajib terjadwal berasal dari kuota wajib. Tanggal yang dipilih saat pengajuan tetap menentukan hak yang dapat dipakai di pratinjau.
3. **Ajukan permohonan** membuka form untuk pegawai berperan Karyawan. Riwayat menampilkan empat entri terakhir milik pegawai beserta jenis, rentang tanggal, durasi dan status. Penetapan wajib juga tercatat. **Lihat semua** membuka riwayat dengan pergantian halaman. Pemberitahuan menampilkan sampai empat kabar HR terbaru yang dialamatkan ke akun ini bila tersedia.
4. Pada detail pribadi berstatus **Menunggu**, pilih **Batalkan permohonan** satu kali. Status menjadi **Ditarik** dan reservasi dilepaskan sesuai masa berlaku hak. Bila pemeriksa telah mengambil keputusan, sistem memeriksa versi permohonan. Untuk pengajuan pribadi yang sudah **Disetujui** dan tanggal mulainya belum lewat, gunakan **Ajukan pembatalan** dengan alasan. Keputusan pemeriksa menyelesaikan pembatalan.
5. **Persetujuan tim** ditujukan bagi Atasan 1 yang ditugasi pada permohonan serta HRD yang berwenang lintas unit. Badge menghitung permohonan dan permintaan pembatalan yang menunggu keputusan, mengecualikan permohonan sendiri dan menghitung tiap permohonan sekali untuk akun rangkap. Badge disembunyikan saat jumlahnya nol. Daftar pribadi tetap terpisah dari daftar untuk diperiksa. Laporan bulanan dan unduhan Excel tersedia di ruang Admin HRD.

### Arti hari pada statistik pribadi

Jumlah untuk Cuti, Sakit dan Izin memakai kategori jenis pada sistem dan tanggal hari efektif dalam tahun berjalan menurut zona waktu aplikasi. Agregasi dibatasi ke pegawai sesi dan masa kerja. Hari penuh menyumbang 1. Durasi sebagian yang bebas potongan menyumbang 1 pada hari kerja, sedangkan setengah hari yang memotong saldo menyumbang 0,5. Cuti wajib dan hari mendatang yang sudah disetujui ikut masuk. Status **Pembatalan diajukan** masih menyumbang hari sampai pembatalannya diterima. Pengajuan menunggu, ditolak, ditarik atau dibatalkan tidak menyumbang hari.

Durasi satu permohonan berasal dari total yang disimpan saat pengajuan. Jenis yang memakai hari kalender dapat menyertakan hari libur dalam durasi tersebut. Statistik menjumlahkan bobot laporan dari `hr_request_day`. Untuk permohonan biasa, bobot mengikuti hari kerja. Untuk koreksi yang memenuhi aturan jenis cuti, bobot mengikuti durasi hasil koreksi pada tanggal kejadian. Setiap hari masuk ke tahun tanggalnya. Karena itu jumlah statistik dapat berbeda dari penjumlahan durasi di riwayat.

## Rekap bulanan dan ekspor Excel

Di **Kepegawaian → Ruang Admin HRD**, pilih tahun, klik **Tampilkan**, lalu pilih departemen dan kategori dan klik **Terapkan filter**. Tautan halaman menyimpan pilihan tersebut. Untuk melihat asal angka, buka detail harian di bawah tabel. **Unduh Excel sesuai rekap** mengunduh `rekap-bulanan-hrd-<tahun>.xlsx` dengan satu lembar bernama `Rekap <tahun>`. Tabel dan lembar Excel memakai filter yang sedang dipilih.

### Cara membaca tabel

- Setiap nama berada pada satu baris. Di halaman, kode pegawai membantu membedakan pegawai bernama sama. Di Excel, kolom pertama berisi nama. Baris pemisah menunjukkan departemen.
- Dari kiri ke kanan ada dua belas kelompok bulan dengan label tahun, misalnya **Jan26**. Urutan tiga kolom per bulan dan pada **TOTAL** ialah **Izin, Sakit, Cuti**. Excel memiliki 40 kolom, terdiri atas Nama, 36 kolom bulanan dan 3 total tahunan. Untuk kategori yang tampil, Excel menyimpan rumus SUM atas 12 sel kategori beserta nilai hasilnya. Jika angka bulan diedit di Excel, totalnya dapat dihitung ulang.
- Satu hari kerja penuh bernilai 1. Untuk pengajuan sebagian hari, gunakan tabel durasi di atas. Sel bulanan yang kosong pada kategori aktif berarti nol hari. Di kolom TOTAL, nol ditampilkan sebagai angka 0. Gunakan bilah gulir atau tombol panah di atas tabel untuk mencapai Desember dan total tahun. Jika filter kategori dipilih, semua pegawai dalam cakupan departemen tetap tercantum dan kolom kategori di luar pilihan dikosongkan, termasuk pada TOTAL.
- Misalnya seorang pegawai memiliki tiga hari cuti dan satu hari sakit di bulan Desember. Saat semua kategori dipilih, tiga sel Desember menampilkan **kosong | 1 | 3** dan kolom total tahun menampilkan **0 | 1 | 3** jika tidak ada hari lain. Pegawai tanpa aktivitas memiliki seluruh sel bulan kosong dan total **0 | 0 | 0**.

### Pegawai dan departemen yang masuk

Tahun laporan mengikuti masa kerja pada `hr_employee.starts_on` hingga `ends_on`. Pegawai yang masuk atau berhenti di tengah tahun tercakup apabila masa kerjanya beririsan dengan tahun pilihan. Rekap mengenali pegawai melalui riwayat penempatan yang berlaku, peran operasional kepegawaian atau hari permohonan yang sah dalam periode itu. Peran yang diperhitungkan ialah karyawan, atasan tingkat satu atau dua, dan HRD. Super Admin dapat mengisi atau mengoreksi tanggal akhir di [editor data pegawai](pegawai.md#mencatat-dan-mengoreksi-akhir-masa-kerja). Status aktif akun login tidak menentukan keikutsertaan historis. Akun administratif yang hanya memiliki profil teknis tanpa penempatan, peran operasional HR maupun hari efektif tidak masuk daftar.

Pada **Semua departemen**, seorang pegawai muncul satu kali di kelompok departemen terakhir yang berlaku pada tahun dan masa kerjanya. Semua hari yang memenuhi syarat pada tahun tersebut dijumlahkan pada barisnya. Kelompok **Belum ada departemen** menampung pegawai yang memenuhi syarat tetapi belum diketahui unitnya. Jika satu departemen dipilih, daftar mencakup pegawai yang pernah ditempatkan pada unit itu dalam periode terkait atau memiliki hari efektif yang tercatat pada unit itu. Jumlah harinya mengikuti departemen yang tersimpan pada tanggal kejadian.

Seorang pegawai, misalnya, pindah dari EUNIKE ke SK pada Juli. Setengah hari izin Februari di EUNIKE dan satu hari sakit Agustus di SK tampil bersama pada **Semua departemen**, dengan nama di kelompok SK. Jika memilih EUNIKE, hanya izin Februari yang masuk. Pada jenis tanpa potongan, baris itu menyumbang 1 di kolom Izin. Jika memilih SK, hanya satu hari sakit Agustus yang masuk. Pegawai dapat muncul pada pemeriksaan dua unit secara terpisah, sehingga untuk menghitung jumlah orang unik lintas unit gunakan **Semua departemen**.

### Menelusuri dan memeriksa perubahan

| Yang perlu ditelusuri | Sumber atau cara memeriksa |
|---|---|
| Daftar pegawai | Dari `src/app/admin/hrd/page.tsx`, telusuri `reportRoster` dalam `src/hr/queries.ts`. Cocokkan ID pegawai, tanggal mulai/akhir, penempatan serta sumber kelayakan sebelum memeriksa pengajuan. |
| Hari yang dihitung | Fungsi `report` pada berkas kueri memilih tanggal pada `hr_request_day` dan kategori pada `hr_leave_type`. Status `APPROVED` serta `CANCEL_REQUESTED` masih berlaku. Tanggal hari harus berada dalam tahun pilihan dan masa kerja pegawai, termasuk tanggal terakhirnya. Hari mendatang yang sudah disetujui dan memenuhi periode tersebut ikut masuk. Pengajuan yang baru menunggu keputusan dan pembatalan yang sudah disahkan tidak menyumbang hari. |
| Tabel, kartu dan Excel | `src/hr/monthly-report.ts` menyusun rekap per ID pegawai, mengelompokkan nilai `fraction` menurut bulan dan kategori, serta memasangkan rincian yang sesuai. `src/hr/components/hr-report.tsx` menampilkan hasil. `src/hr/monthly-report-xlsx.ts` menyusun lembar Excel dari hasil yang sama. |
| Rekonsiliasi untuk suatu filter | Jumlahkan hari pada detail untuk satu kategori. Hasilnya harus sama dengan angka kartu kategori itu dan jumlah TOTAL pegawai pada kolom kategori yang sama. Cocokkan jumlah per pegawai dan susunan departemen pada unduhan. |
| Pengujian regresi | Coba tahun tanpa transaksi, dua pegawai dengan nama sama, tanggal mulai/berhenti di batas tahun, pegawai tanpa unit, mutasi, pecahan hari dan pembatalan. Pilih satu kategori dan periksa bahwa semua nama tetap ada. Pada Excel, periksa urutan Izin/Sakit/Cuti, satu lembar dan penjumlahan sel numerik. |

## Skenario penerimaan

- Jalankan tests/hr/domain.test.ts untuk rentang, alokasi, otorisasi penilai dan segmen. Gunakan tests/hr/database.integration.ts untuk idempotensi, penarikan/pembatalan, kasus kalender berubah dan persaingan transaksi.
- Di peramban uji, pratinjau satu setengah hari, ganti tanggal, lalu periksa bahwa pratinjau lama tidak langsung dipakai. Bandingkan rekap HRD dengan hari yang tercatat.

## Batas dan keputusan terbuka

- Data awal membekali delapan jenis pengajuan. Hanya ANNUAL yang aktif pada pemasangan awal. Alur persetujuan kedua dan integrasi penggajian belum tersedia. Koreksi setelah persetujuan berlaku untuk izin pribadi per jam yang memenuhi syarat.
- Atasan 1 dapat membuka **Riwayat penugasan saya** dari antrean HP. Daftar penugasan terdahulu serta daftar terbaru desktop memakai `requestsFor` yang dibatasi 500. Riwayat pribadi dan hitungan tugas di HP memakai kueri tersendiri. Ekspor HRD berasal dari kueri laporan terpisah.

## Sumber implementasi

- `src/hr/leave-service.ts`
- `src/hr/request-correction.ts` dan `src/hr/correction-balance.ts`
- `src/hr/domain.ts`
- `src/hr/actions/leave.ts`
- `src/hr/queries.ts` · `personalBalance`, `personalRequests`, `personalStats`, `reviewCount` dan `reviewQueue`. Hitungan serta daftar menggunakan kondisi pemeriksa yang sama.
- `src/app/hr/(portal)/page.tsx`, `src/app/hr/(portal)/approval/page.tsx` dan `src/hr/components/request-decisions.tsx`
- `src/hr/proof-storage.ts`
- `src/hr/components/request-form.tsx`
- `src/hr/components/hr-report.tsx`
- `src/hr/monthly-report.ts`
- `src/hr/monthly-report-xlsx.ts`
- `src/db/reference-data.ts`

## Verifikasi rekap, 3 Desember 2026

| Pemeriksaan | Hasil |
|---|---|
| `npm run test:hr` | Dua belas tes lulus, terdiri atas delapan tes domain HR dan empat tes rekap bulanan. Kasus rekap mencakup pegawai tanpa transaksi, mutasi, filter kategori, urutan unit dan pecahan hari. |
| `npm run docs:generate`, `npm run check:docs -- --base-dir <direktori-rilis-sebelumnya>` | Indeks sumber, kepemilikan dokumen, impor lokal, kontrak API, tautan, dan kesesuaian lima Word dengan PDF lulus. Basis perbandingan ialah isi asli `superapp-Eunike2.zip`. |
| `node --test tests/docs/module-sync.test.mjs` | Empat tes pemeriksaan dokumen lulus. |
| `npm run test:hr:xlsx` | Tiga tes lulus. Berkas diparsing ulang untuk memeriksa 40 kolom, nama sebagai teks, pecahan dan nol numerik, rumus SUM dengan hasil tersimpan, filter kosong, serta tahun tanpa pegawai. |
| `npm run typecheck`, `npm run build` | Pemeriksaan tipe dan build produksi Next.js 15.5.29 berhasil. |
| `npm run test:hr:db` | Pada PostgreSQL 17.12 terisolasi, 19 dari 19 tes lulus (18 subuji dan satu induk), termasuk akses, transaksi dan laporan. |
| Chromium 158, aplikasi hasil build dan DB uji | Super Admin mengisi 31 Agustus 2026, menyimpan dan memuat ulang editor. HRD mendapati 10 pegawai pada empat unit di tahun 2026, lalu sembilan pegawai di tahun 2027. Login BPE tanpa peran HRD ditolak saat membuka URL langsung. |
| Pemeriksaan keluaran melalui halaman | Rincian, filter, nol dan setengah hari sesuai. Sampel Desember menunjukkan tiga hari cuti dan satu hari sakit. Dua hasil unduhan dari browser sesuai tabel, masing-masing satu lembar, 40 kolom, dan panel beku B3. Pada lebar 390 piksel, total Desember terjangkau dengan menggeser tabel. |
| Chromium, komponen HrReport dengan 76 pegawai fiktif pada dua unit | Lulus pada 1366 × 768 dan 390 × 844. Nama dan dua baris kepala tetap terbaca saat digulir. Uji mencakup tombol Jan/Des, dua filter, nol dan pecahan hari pada kolom yang tepat, arsiran kategori dan unduhan Excel. |

## Bukti pada clone

**IMPLEMENTED_VERIFIED untuk skenario berikut.** Suite domain HR dan integrasi PostgreSQL lulus untuk hak, pratinjau hari, pengajuan serentak, persetujuan dan perubahan saldo. Alur visual setiap peran masih memerlukan UAT. [Bukti eksekusi](../qa/clone-runtime.md).

## Tampilan portal dan kalender

Pegawai membuka layanan ringkas dari Home melalui pintu Staff. Admin HRD mengakses laporan di `/admin/hrd`. Kalender membaca ketidakhadiran yang berlaku dari data pengajuan dengan pembatasan pemilik/tim/HR. Periksa [aturan kalender](../calendar.md) saat mengubah persetujuan atau pembatalan cuti.

## Regresi antrean HR, 10 Desember 2026

Pada database uji yang sudah menjalankan `npm run test:hr:db`, 501 permohonan sintetis bertanggal 2030 dapat mengisi halaman pertama antrean HRD. Uji browser kini mengikuti tautan **Berikutnya** sampai menemukan permohonan yang dicari atau mencapai halaman terakhir. Dalam pengujian Chromium 158 pada PostgreSQL 17.10, HRD menemukan permohonan tersebut, atasan lain tidak dapat melihatnya, dan pemohon berhasil menariknya. Perintah `npm run test:portal:hr-ui` lulus pada database tersebut.

## Mengurutkan daftar pada Admin HRD

Pada tabel bulanan **Ruang Admin HRD**, klik **Nama karyawan** untuk membalik urutan A–Z atau Z–A dalam setiap departemen. Panah biru menunjukkan arah aktif. Kode tetap tampil di bawah nama. Departemen, bulan, kategori dan total berfungsi sebagai label. Tautan pengurutan bulanan lama yang menunjuk kolom lain menampilkan urutan nama A–Z. Detail harian tetap memiliki pengurutan sendiri. Berkas Excel menggunakan filter serta susunan laporan standar.

Menu **Urutkan** pada antrean dan daftar permohonan bekerja terpisah. Pilih karyawan, jenis, sumber, tanggal mulai/akhir, jumlah hari atau status. Basis data menerapkan pilihan sebelum mengambil maksimal 500 baris per daftar. Pada rincian permohonan versi Admin, tanggal pengajuan dan jejak keputusan masing-masing memiliki pengurutan sendiri.

## Latihan HR tahun 2027

Setelah memasang data pengujian melalui `npm run db:demo`, pilih **2027** di Ruang Admin HRD. Basis latihan memiliki tiga jenis tambahan berawalan **Simulasi**, satu untuk setiap kategori. Pada basis latihan baru, kalender 2027 memuat sepuluh contoh penutupan unit selama pemeliharaan gedung. Pengajuan menggunakan hari kerja unit yang berlaku pada tanggal kegiatan. Jika kalender terverifikasi sudah tersedia, seeder menggunakan kalender itu. Sepuluh pegawai menerima hak awal 12 hari bebas dan dua hari wajib. Lampiran dibutuhkan pada jenis Sakit simulasi jika durasi melebihi dua hari. Semua kasus sakit bawaan berdurasi satu atau dua hari.

| Kategori | Jumlah permohonan | Hari efektif pada rekap tahun 2027 |
|---|---:|---:|
| Cuti | 10 | 9 |
| Sakit | 10 | 8 |
| Izin | 10 | 6 |

Setiap kategori berisi lima permohonan disetujui dan masing-masing satu permohonan menunggu, ditolak, ditarik, menunggu keputusan pembatalan, dan dibatalkan. Permohonan dengan pembatalan yang masih menunggu tetap masuk rekap. Dimas muncul pada daftar pegawai dengan total nol. Rio pindah dari EUREKA ke EUNIKE pada 1 Juli. Filter EUREKA mencatat izin setengah hari pada Februari dengan bobot laporan 1 dan sakit sehari pada April untuk Rio. Pengajuan izin Bayu pada 5 Mei memakai 4 jam. Nara memakai 2 jam pada 20 Oktober. Masing-masing menyumbang 1 pada kolom Izin setelah disetujui. Filter EUNIKE mencatat izin sehari pada Agustus. Pada Semua departemen, Rio muncul sekali di EUNIKE dengan seluruh hari tersebut.

Untuk alur pembatalan tanpa atasan, buka permohonan cuti Mira pada 17 November menggunakan akun HRD Nara. Membuka riwayat menunjukkan keputusan sebelumnya dan alasan pembatalan. Persetujuan pembatalan mengurangi rekap cuti menjadi delapan hari dan mengembalikan saldo selama hak masih berlaku. Gunakan basis demo baru untuk membandingkan kembali angka awal setelah latihan mengubah data.

## Tampilan Admin, Desember 2026

Di rekap harian HRD, nama jenis pengajuan membuka rincian. Nama aksesibel tautan menyebutkan pegawai dan tanggal sehingga dua pengajuan sejenis dapat dibedakan. Panel rincian dan unduhan bukti mengikuti pola Admin. Pada pengujian, periksa satu tautan harian dan satu unduhan terotorisasi, lalu cocokkan kembali angka rekap bulanan setelah mengganti urutan nama.

## Koreksi izin yang telah disetujui

Satu pengajuan pribadi 2/4 jam dapat beralih ke jenis cuti pemotong saldo pada tanggal kejadian. Otorisasi hanya untuk Atasan 1 yang ditugaskan dan pernah menyetujui permohonan itu. Pegawai, HRD dan atasan lain tidak memperoleh hak koreksi melalui akses baca. Pengajuan biasa tetap memerlukan saldo cukup. Perubahan berulang menghitung selisih terhadap koreksi efektif terakhir. Permohonan menyimpan status Disetujui. Rekap bulanan dan Excel membaca jenis serta bobot yang berlaku pada hari kejadian. [Langkah pengguna, ilustrasi minus dan bukti pengujian](../qa/koreksi-izin-atasan.md).

Koreksi hanya tersedia mulai tanggal kejadian dan untuk pasangan atasan–bawahan yang masih berlaku. Pilihan tujuan mengikuti status jenis, durasi aktif, dasar hitung, batas hari dan bukti yang sudah ada. Layanan mempertahankan unit kerja dan informasi hari kerja dari pengajuan asal. Jika jenis yang menghitung hari kalender mengizinkan koreksi pada hari nonkerja, laporan menampilkan jumlah koreksi tanggal tersebut. Pemeriksaan benturan tanggal dan versi mencegah pemrosesan ganda. Saat membalik potongan, selisih mengurangi kekurangan yang masih terbuka atau mengikuti masa berlaku hak yang telah terpakai.
