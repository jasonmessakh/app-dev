# Ruang lingkup produk dan penerimaan

**INFERRED dari alur yang tersedia.** Produk memberi keluarga jalan untuk mendaftar Sahabat Kristus dan memberi petugas yayasan ruang kerja untuk memproses pendaftaran serta pengajuan cuti. Identitas yang sama dapat menghubungkan beberapa tugas internal. Target penerimaan organisasi, SLA, kebijakan retensi dan persetujuan akhir pemilik produk adalah UNKNOWN tanpa dokumen keputusan atau hasil UAT baru.

## Aktor, kebutuhan dan contoh penerimaan

Kriteria berikut menerjemahkan perilaku sumber menjadi pemeriksaan yang dapat dilakukan pada instalasi uji. Keberadaan kriteria belum menunjukkan bahwa skenario berhasil dijalankan.

| Aktor dan kebutuhan | Hasil yang dapat diperiksa | Rujukan |
|---|---|---|
| Keluarga ingin menunda tanpa mengisi seluruh detail calon. | Pilih menunda. Registrasi berstatus ditunda. Aksi tidak menambahkan anak, orang tua atau referensi lanjutan. | [Pendaftaran SK](../modules/pendaftaran-sk.md) |
| Referensi ingin mengisi satu formulir yang diberikan petugas. | Buka token referensi valid. Kiriman mengubah isFill dan tersimpan pada subjek yang sesuai. Pembukaan/kiriman berikutnya setelah sukses pertama menunjukkan sudah terisi. | [Pendaftaran SK](../modules/pendaftaran-sk.md) |
| Calon keluarga ingin memulai dari HP. | Visi Misi dan pendaftaran dapat dibuka tanpa login. | [Pendaftaran SK](../modules/pendaftaran-sk.md) |
| BPE ingin memeriksa kandidat dan menetapkan wawancara. | Penugasan tampil pada akun yang ditunjuk. Hasil yang dicatat dapat dibaca BPE dan tetap dibedakan dari keputusan diterima/ditolak. | [Wawancara](../modules/wawancara.md) |
| Petugas ingin memperbarui kehadiran pasangan. | Ubah satu centang pada sesi yang sama. Ekspor menunjukkan satu catatan untuk sesi/pendaftaran, status akhir dan nama pencatat. | [Absensi calon SK](../modules/absensi-sk.md) |
| Pengurus ingin mencatat kehadiran anggota grup. | Mulai sesi di grup yang ditugaskan, tandai kehadiran peserta dan periksa ringkasannya. Admin BPE dapat memeriksa hasil sesi yang dihitung melalui laporan semester. | [Absensi anggota](../modules/absensi-anggota.md) |
| Super Admin ingin mencari anggota keluarga. | Buka keluarga lalu pilih profil anggota. Tanggal lahir, detail 37 kolom profil, keanggotaan dan status grup ditampilkan juga untuk anak tanpa akun. | [Direktori keluarga](../modules/keluarga.md) |
| BPE ingin mendaftarkan anak kedua dari keluarga lama. | Cocokkan keluarga sesuai nama/kontak atau ambil keputusan manual. Aktivasi mempertahankan profil orang tua dan menambahkan anak yang memenuhi aturan pemeriksaan. | [Aktivasi](../modules/aktivasi.md) |
| BPE ingin membawa komitmen anak ke semester berikutnya. | Baris baru mengikuti nominal lama. Nominal semester sasaran yang sudah diubah tetap bertahan. | [Persembahan](../modules/persembahan.md) |
| Superadmin ingin mengganti label pertanyaan tanpa kehilangan keterlacakan. | Publikasikan draf dan kirim formulir baru. Respons baru menunjuk versi baru; respons lama tetap mengacu ke versi sebelumnya. | [Form Builder](../modules/form-builder.md) |
| Pegawai baru memerlukan akses HR sekaligus mempertahankan tugas sebelumnya. | Aktifkan penugasan pada profil yang sama. Periksa grup peran, unit dan atasan, lalu masuk kembali dengan akun itu. | [Direktori pegawai](../modules/pegawai.md) |
| Pegawai ingin mengetahui potongan sebelum mengirim cuti. | Pratinjau menunjukkan hari efektif dan alokasi. Permohonan berulang dengan key milik pegawai yang sama menghasilkan satu pengajuan. | [Cuti](../modules/cuti.md) |
| Atasan ingin memeriksa penugasan dan HRD ingin merekapnya. | Putusan atas diri sendiri ditolak. Persetujuan yang sah mencatat versi, keputusan dan hari kerja; rekap mencakup juga pegawai tanpa hari yang disetujui. Ketiga kategori dijumlahkan per bulan dan per tahun. Setelah memilih tahun, departemen atau kategori, angka pada tampilan cocok dengan ekspor Excel. | [Cuti](../modules/cuti.md) |
| Superadmin ingin menerapkan kuota setelah meninjau dampak. | Pratinjau tidak menerbitkan hak. Commit yang valid memperbarui kuota dan audit. Kalender yang berubah memerlukan verifikasi ulang. | [Kebijakan](../modules/pengaturan-hr.md) |
| Anggota biasa ingin masuk ke akun pribadi. | Sesi valid dari pintu mobile membuka Home. Tab Profil menampilkan nama dan email. Pengguna yang wajib mengganti sandi menuju /password. | [Identitas](../modules/identitas.md) |
| Member dengan tugas Staff memakai dua pintu. | Dengan akun rangkap yang sama, kedua pintu membuka Home dengan kotak Member di atas Staff. Home, Kalender dan Profil tersedia di navigasi bawah. | [Identitas](../modules/identitas.md), [Profil](../modules/profil.md) |
| Admin BPE bertugas lintas cabang. | Di HP tugas BPE hanya mencatat absensi calon SK. Di desktop ia mengelola pendaftaran, jadwal dan daftar ulang seluruh cabang. | [Absensi calon SK](../modules/absensi-sk.md), [matriks izin](../security/permissions.md) |
| Orang tua sudah menjadi Staff saat aktivasi. | Peran Member ditambahkan pada identitas yang cocok. Login Staff, sandi dan penugasannya tetap berlaku. Orang tua yang mendapat akun baru masuk dengan email pribadi dan sandi awal MM-DD-YYYY lalu mengganti sandi. | [Aktivasi](../modules/aktivasi.md) |
| Pemilik tugas dan Admin ingin melihat perubahan jadwal. | Batalkan wawancara lama dan buat jadwal baru dengan pewawancara lain dari detail pendaftaran. Pada pembacaan ulang, jadwal lama hilang dan jadwal baru muncul bagi pewawancara yang ditugaskan. Kalender desktop BPE menunjukkan perubahan untuk cabang terkait. | [Kalender](../modules/kalender.md), [skenario penerimaan](../qa/portal-kalender.md) |

## Batas keputusan

- **CONFIRMED.** Dashboard SK, laporan HRD dan beranda akun menggunakan data berbeda. Identifikasi layar sasaran jika permintaan menyebut “dashboard”.
- **CONFIRMED.** Pada beranda Admin yang berwenang mengelola SK, kartu Manajemen Grup membuka pengelolaan operasional. Kartu Konseling menaut ke maintenance. Profil pribadi tersedia di HP. Skema Event dan Evaluasi belum menghasilkan alur kerja operasional pada rute saat ini.
- **NEEDS_CONFIRMATION.** Pemilik produk perlu menetapkan aturan nilai evaluasi, akses catatan konseling dan peristiwa keuangan yang ingin dilaporkan sebelum implementasi fitur tersebut.
- **PROPOSED.** Pakai data sintetis, aktor dengan dua peran dan kasus retry/concurrency dalam UAT. Simpan tanggal, versi sumber, konfigurasi, hasil yang diharapkan, hasil aktual dan keputusan penerimaan bersama bukti yang telah disamarkan.

Status seluruh layanan dan titik masuk kode tersedia di [peta modul aktif](../../PETA_MODUL_EUNIKE.md).

### Koreksi durasi aktual oleh Atasan 1

Pegawai mengajukan izin 2 jam yang disetujui atasannya. Setelah kejadian, atasan mengoreksi menjadi cuti setengah hari, kemudian sehari penuh dengan alasan. Pegawai melihat pemberitahuan dan riwayat. Perubahan kedua hanya mengambil tambahan 0,5 hari. Saldo yang kurang dilunasi dari pemberian jatah bebas. Rekap dan Excel HRD menghitung satu kejadian pada tanggal izin. [Skenario uji](../qa/koreksi-izin-atasan.md).

## Penerimaan absensi berbasis keluarga dan tipe grup

Uji satu kelas Balita dengan dua saudara dan orang tua yang juga guru. Catatan orang tua tersimpan sekali, status anak diisi sendiri, dan satu tamu bernama hanya dapat dicatat untuk anak yang hadir saat belum ada orang tua yang ditandai hadir. Periksa pula kelas Anak Kecil/Besar tanpa anak aktif, akun rangkap pada grup dewasa, akses pengurus lintas grup serta semester yang melintasi perubahan tipe. Gunakan [SKA-01 sampai SKA-12](../qa/absensi-keluarga.md) dan [panduan laporan](../modules/absensi-anggota.md).

Kelas BOR menggabungkan peserta menurut relasi grup asal. Pertemuan massal QR mencatat diri peserta dengan akun terautentikasi pada jendela WIB. [Penerimaan kelas BOR, QR, pembatalan dan keanggotaan KTB](../qa/bor-pertemuan-qr.md).

## Pendaftaran Anak pada Tahap 0

Pengirim Visi Misi pertama adalah satu-satunya pengaju untuk keluarga dan periode SK itu. Pasangan hanya memantau pengajuan serta menjawab undangan individu miliknya. Satu formulir bisa mendaftarkan dua anak dan mencatat saudara lain. Hanya yang bertanda Ya masuk daftar ulang. Usia di bawah lima tahun merupakan informasi. Grup awal SK Anak Balita dan kebijakan pendamping mengikuti [keputusan serta pengujian Tahap 0](../qa/tahap-0.md). Alur lengkap untuk keluarga lama masih dalam pengembangan dan menjadi bahan diskusi. Parent Control belum dirilis.
