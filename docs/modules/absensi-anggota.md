# Absensi Anggota SK dan laporan semester

## Tujuan dan kriteria penerimaan

Pengurus mencatat kehadiran per **profil peserta dalam satu sesi grup**. Seorang anak dapat memiliki catatan sendiri dengan identitas profil yang dibentuk saat aktivasi keluarga. Absensi Anggota SK bisa dipakai pada SK Anak, Turra, KTB Kelompok, dan KBK sesuai penugasan pengurus. Absensi calon di alur pendaftaran memakai identitas pasangan dan memiliki halaman tersendiri.

## Kemampuan yang tersedia

| Pengguna | Pintu masuk | Kegiatan |
|---|---|---|
| Pengurus aktif | Portal Member/Staff → Absensi anggota | Buka grup yang diurus, mulai atau lanjutkan sesi, isi kehadiran dan lihat riwayat sesi. |
| Admin BPE dan Super Admin | Portal admin → Pilih modul → Absensi Anggota SK | Pilih grup dan semester, telusuri pertemuan dan unduh rekap Excel. |
| Super Admin | Pengaturan aplikasi | Kelola daftar pilihan alasan tidak hadir. Catatan yang sudah digunakan mempertahankan label saat disimpan. |

## Alur dan batas kewenangan

1. Saat pengurus memilih grup, server memeriksa hubungan profil–grup, status Aktif, penanda pengurus, dan status aktif grup. Izin diperiksa kembali pada pembacaan dan penyimpanan. Akses laporan semester menggunakan peran Admin BPE atau Super Admin.
2. Pilih **Dihitung untuk semester** atau **Tidak dihitung · catatan saja**. Nama pertemuan bersifat opsional untuk sesi yang dihitung dan wajib bagi kegiatan tambahan yang tidak dihitung.
3. Jika grup sudah memiliki sesi pada tanggal WIB yang sama, lanjutkan sesi sebelumnya atau konfirmasikan nomor sesi tambahan. Server menolak pembuatan dari hitungan sesi atau tanggal yang sudah berubah.
4. Saat sesi dibuka, daftar hadir menyalin profil, nama dan peran peserta yang memenuhi kebijakan tipe grup pada saat itu. Semua peserta dimulai dari **Belum dicatat**. Pengurus memilih **Hadir** atau **Tidak hadir**. Panel opsional dapat dibuka untuk menulis catatan kehadiran atau memilih alasan ketidakhadiran.
5. Pengurus dapat menyimpan sebagian daftar dan melanjutkan melalui riwayat. Perubahan memeriksa versi baris peserta agar isian yang lebih baru tidak tertimpa. Perpindahan anggota antarkelompok sesudah sesi dibuat tidak mengubah daftar yang disimpan.

## Data, antarmuka dan integrasi

Migrasi `drizzle/0003_absensi_anggota.sql` menambah `absensi_sesi`, `absensi` dan `absensi_alasan`. Sesi merujuk grup dan profil pembuat. Tanggal WIB dan urutan sesi membedakan beberapa pertemuan satu hari. Satu baris peserta menghubungkan sesi dan profil, menyimpan nama ketika sesi dibuka, status kehadiran, keterangan sesuai status, serta versi, waktu dan petugas perubahan terakhir. Alasan menyimpan ID referensi dan salinan label. Data pembentuk rekap berasal dari daftar peserta sesi, bukan daftar anggota saat admin membuka laporan.

- Layanan pengurus dan penyimpanan berada di `src/lib/member-attendance.ts`.
- Alur pengurus tersedia di `/portal/absensi-anggota`. Rincian sesi memakai `/portal/absensi-anggota/[id]`.
- Laporan berada di `/admin/absensi-anggota`. Parameter `group` dan `semester` memilih rekap. Parameter opsional `sesi` memilih rincian dari grup dan semester yang sedang ditampilkan.
- Pengambilan data, perhitungan dan pembuatan berkas Excel berada di `src/member-attendance/report-data.ts`, `report.ts` dan `report-xlsx.ts`.

## UI dan operasi

### Membaca laporan

Pilih grup dan semester lalu klik **Tampilkan**. S1 menggunakan Januari–Juni dan S2 Juli–Desember, menurut tanggal pelaksanaan WIB. Filter grup menawarkan grup yang sudah pernah membuka sesi, termasuk grup dengan data historis. Setiap kolom P1, P2, dan seterusnya menunjuk tepat satu sesi yang dihitung, diurutkan tanggal lalu nomor sesi dalam hari. Klik nomor pertemuan untuk melihat tanggal, nama pertemuan, peserta, dan keterangan tersimpan.

| Isi sel | Makna dalam perhitungan |
|---|---|
| H | Peserta hadir, termasuk peserta yang terlambat. |
| T | Peserta tidak hadir. Alasan opsional tersedia di rincian pertemuan. |
| ? | Pengurus belum mencatat peserta. |
| — pada matriks | Profil berada di luar daftar peserta sesi tersebut sehingga sesi dikeluarkan dari penyebut anggota. |

**Hadir/Total** menampilkan jumlah kehadiran yang sudah dicatat dibanding jumlah sesi yang dihitung dan diikuti sebagai peserta terdaftar. Jika pencatatan kelompok peserta yang digunakan untuk menilai anggota itu belum selesai, persentase dan status akhir anggota ditunda, dengan label **Belum lengkap**. Anggota yang hanya terdaftar pada sesi lengkap memperoleh persentasenya. Jumlah hadir per kolom diperbarui mengikuti pencatatan. Persentase per kelompok muncul setelah peserta kelompok tersebut dicatat. Pada sesi lama, kelengkapan mengikuti daftar peserta historis.

Contoh: Raka tercatat hadir di tiga dari lima sesi yang dihitung. Raka memperoleh 60%, label **Aman** dan bar hijau. Dua dari lima menghasilkan 40%, label **Perlu tindak lanjut** dan bar merah. Pembanding memakai pecahan sebelum pembulatan. Kegiatan tambahan yang tidak dihitung tersimpan dalam riwayat pengurus dan dikeluarkan dari seluruh angka semester. Anggota yang baru bergabung sejak P4 hanya mempunyai penyebut dari sesi yang memuat profilnya.

**Ekspor Excel** menggunakan filter dan isi matriks yang tampil ketika halaman dibuka. Berkas berisi angka persentase numerik, label status, ringkasan per kolom, serta kunci nomor pertemuan beserta tanggal, nomor sesi dan nama. Kolom nama dan baris judul ditahan saat lembar digeser. Muat ulang halaman untuk mengambil perubahan yang baru saja disimpan pengurus.

## Verifikasi dan batasan

Tiga hasil uji lokal berikut mengacu pada edisi absensi per profil sebelumnya. Pemeriksaan kebijakan tipe dan keluarga menggunakan [skenario SKA](../qa/absensi-keluarga.md).

- `npm run test:sk:member-report` menguji klasifikasi tepat 60%, nilai di bawah batas sebelum pembulatan, keanggotaan lintas sesi, pertemuan parsial, nilai literal Excel, sel persentase numerik dan kolom setelah Z. Tiga pengujian lokal lulus. Berkas hasil juga dibuka ulang dengan openpyxl untuk memverifikasi persentase numerik, nama literal dan pembekuan kolom/baris.
- `node --import tsx --test --test-force-exit tests/sk/member-report.integration.ts` memeriksa filter tanggal WIB pada batas semester, grup berbeda, kegiatan tambahan dan nama peserta saat sesi dibuka. Gunakan database sintetis bermigrasi dengan nama berakhiran `_test`.
- Pada UAT, jalankan dua pertemuan pada hari yang sama, simpan catatan dari dua perangkat, nonaktifkan alasan yang pernah dipakai, lalu periksa detail, status, dan Excel dengan akun BPE dan Super Admin. Periksa juga penolakan melalui URL langsung dengan akun HRD dan pengurus biasa.

## Integrasi kalender

Pengurus membuka absensi saat pertemuan berlangsung. Modul tidak menerbitkan jadwal, bergantung pada tabel Event, atau menambahkan agenda per peserta. Daftar agenda bulanan portal memiliki sumber dan aturan akses sendiri. [Kontrak kalender](../calendar.md).

## Perubahan keanggotaan dan pengurus

Penugasan dilakukan dari Manajemen Grup oleh Super Admin. Jika BPE memindahkan anggota yang juga pengurus, penugasan di grup asal tetap berlaku. Daftar peserta sesi yang sudah dibuka tetap mengikuti saat pembukaan sesi. Penonaktifan tipe masih memungkinkan grup aktif membuka absensi. [Panduan admin](group.md).

Arsip grup membatasi akses pengurus ke sesi yang tersimpan selama grup berstatus arsip. Admin BPE dan Super Admin masih dapat membuka laporan semester dari sesi yang telah dicatat. Nama peserta mengikuti snapshot sesi. Nama grup di pemilih laporan mengikuti master grup saat ini.

Untuk menguji sesi pengurus dan pembacaan laporan dalam satu perintah, jalankan `npm run test:sk:member-db` pada PostgreSQL lokal bermigrasi dengan nama database berakhiran `_test`. Pengujian perhitungan dan berkas Excel juga berjalan dalam `npm run check:local`.

## Pengurutan pada halaman Admin

Di laporan semester Admin, klik nama anggota, jumlah hadir, persentase, status atau panah di samping nomor pertemuan untuk mengurutkan peserta. Nomor pertemuan membuka rincian peserta. Pilihan **Urutkan** pada rincian bekerja terpisah. Susunan pertemuan dan format ekspor Excel mengikuti laporan semester semula.

## Data latihan semester satu 2027

Pada database demo baru, pilih **2027 S1**. SK Yusuf, SK Yakub, KBK 1 KG, KBK 1 Athalia, dan Turra Ortu Adulting masing-masing memiliki satu pengurus, lima peserta serta sesi 16 dan 23 Januari. Sesi kedua KBK 1 Athalia menyisakan dua peserta belum dicatat. Pertemuan tambahan Turra Ortu Adulting tanggal 23 Januari tersimpan pada riwayat pengurus dan dikecualikan dari perhitungan semester. Uji dengan membandingkan rincian peserta pada layar dengan rekap Excel.

## Tampilan Admin, Desember 2026

Pada laporan semester, **Tampilkan** menerapkan grup dan semester. **Ekspor Excel** mengunduh laporan untuk pilihan tersebut. Pilih nomor pertemuan untuk membuka rincian dan **Tutup rincian** untuk kembali ke matriks. Pilihan urut bertahan selama panel dibuka atau ditutup. Kepala kolom yang aktif menyatakan arah urutan. Uji nomor pertemuan dan panah urut di sebelahnya sebagai dua tujuan terpisah.

## Mengisi daftar hadir keluarga, anak dan guru

Pada pembukaan sesi, server memakai konfigurasi terakhir yang disimpan untuk UUID tipe. Tabel ini menunjukkan pengaturan awal pada tipe resmi. Super Admin dapat mengubah setiap tipe, termasuk ketiga tipe anak.

| Tipe atau kebijakan sesi | Yang dicatat pengurus | Cara membaca hasil |
|---|---|---|
| SK Balita | Pilih Hadir atau Tidak hadir untuk anak, ayah dan ibu secara terpisah. Catat guru pada bagian Guru. | Kehadiran anak dinilai dari baris anak. Pembacaan keluarga memperlihatkan siapa yang mendampingi. Kelengkapan anak dan guru diperiksa sendiri-sendiri. |
| SK Anak Kecil dan SK Anak Besar | Isi daftar anak dan guru secara terpisah. | Misalnya **SK Lukas — Anak** dan **SK Lukas — Guru**. Satu kelas anak memerlukan anggota anak untuk membuka sesi. |
| KBK, KTB Kelompok, orang tua Turra | Ikuti kebijakan tipe ketika sesi dibuka. Pada mode gabungan, pilih status sekali untuk orang yang juga pengurus. | Hitung satu orang sekali per sesi. Mode per tipe dapat membatasi peserta pada anggota atau memisahkan laporan pengurus. |
| Sesi lama tanpa kebijakan tersimpan | Lanjutkan pencatatan pada peserta asli yang tersedia. | Angka historis memakai roster asli. Data grup atau keluarga saat ini tidak digunakan untuk menebak peran lampau. |

Dua saudara dapat merujuk orang tua yang sama. Pengurus mencatat kehadiran profil tersebut sekali untuk sesi itu. Bila orang tua juga menjadi guru, status yang sama digunakan pada konteks keluarga dan guru. Rujukan per anak tidak menambah jumlah orang unik. Jika hubungan keluarga belum jelas, pengurus tetap dapat mencatat anak dan meminta pemeriksaan keluarga sebelum menyebut seseorang sebagai ayah atau ibu.

**Pendamping lain.** Untuk anak yang hadir, pengurus dapat mencatat satu nama pendamping lain bila ayah dan ibu sama-sama belum ditandai hadir. Orang tua yang belum dicatat memenuhi kondisi ini. Tamu terikat pada anak dan sesi tersebut. Jika kemudian ayah atau ibu dinyatakan hadir, atau kehadiran anak dikoreksi menjadi tidak hadir, hapus tamu secara eksplisit agar perubahan konsisten. Nama tamu merupakan keterangan kunjungan dan tidak mempunyai persentase atau status semester.

**Semester dengan kebijakan berbeda.** Periksa bagian laporan yang sesuai dengan peran tersimpan pada tiap sesi. Misalnya, sesi pertama dibuka saat grup bertipe Balita. Sebelum sesi kedua, Super Admin memindahkan grup ke Anak Kecil yang sudah diatur menjadi **Kelas anak tanpa pendamping** dan **Anak saja**. Sesi pertama mempertahankan Anak, Guru dan keluarga. Sesi kedua memakai Anak saja sebagaimana konfigurasi efektif tujuan. Nomor dan angka tiap pertemuan dapat dibandingkan dalam satu semester. Sesi tambahan yang dikecualikan tetap tersedia dalam riwayat. Ekspor Excel mengikuti laporan terpilih. Panduan teknis dan skenario pembanding tersedia di [QA absensi keluarga](../qa/absensi-keluarga.md).

Untuk semester yang seluruhnya berisi sesi historis, Excel menggunakan lembar **Absensi semester**. Untuk semester dengan kebijakan tersimpan, Excel menyajikan bagian yang relevan per lembar dan rincian **Keluarga** bila ada anak pada sesi keluarga. Nomor pertemuan P1, P2 dan seterusnya tetap sama lintas bagian. Jika guru disertakan, orang tua yang juga guru masuk satu kali ke bagian **Guru** pada mode terpisah atau **Anak dan Guru** pada mode gabungan. Orang tersebut ditampilkan lagi sebagai ayah atau ibu pada rincian anak dengan status yang sama.

Sesi latihan 16 dan 23 Januari 2027 pada fixture demo dibentuk tanpa snapshot kebijakan. Untuk menguji aturan keluarga dan guru, buka sesi baru melalui portal pada lingkungan uji.

Dalam kelas yang menyertakan guru, pengurus aktif yang juga anggota memakai peran Guru pada roster. Dalam grup dewasa yang memisahkan pengurus, profil rangkap memakai baris Pengurus. Pada grup tanpa UUID tipe, hanya anggota aktif yang masuk roster.

**Kelas keluarga dengan laporan gabungan.** Apabila Super Admin memilih **Anak dan guru dalam satu laporan**, satu matriks **Anak dan Guru** memuat setiap peserta anak atau guru sekali. Pada sesi itu baris anak dan guru sama-sama memengaruhi kelengkapan matriks gabungan. Kehadiran orang tua biasa dan tamu tetap dibaca melalui bagian pendamping dan rincian keluarga. Untuk kelas keluarga dengan **Anak saja**, guru dikeluarkan dari roster sebagai guru sementara pencatatan keluarga tetap berjalan. Sesi yang sudah dibuka menggunakan kombinasi pengaturan sebelumnya.

## Presensi dari BOR dan pertemuan QR

[Roster BOR](event-bor.md) dapat memuat satu profil melalui beberapa grup. Pilih baris orang dan grup asal. Pada pertemuan massal, [pindai QR](pertemuan-qr.md) perlu tepat satu kecocokan atas profil pemindai. Pengurus grup menyelesaikan pencatatan manual pada sesi QR grupnya sendiri. Sesi grup biasa tetap dapat dibuka melalui alur pengurus. Bandingkan rekap per grup dengan status dihitung, peserta beku dan pembatalan. Pembatalan pertemuan memerlukan otorisasi Super Admin dan menyimpan catatan historis.
