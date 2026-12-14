# Kelas BOR dan absensi lintas grup

Satu kelas BOR dapat mempertemukan peserta dari beberapa grup. Super Admin memilih **relasi profil–grup** yang mengikuti kelas dan menetapkan petugas kelas. Pada saat mencatat, satu baris mewakili orang dalam grup asal yang dipilih. Jika orang yang sama mengikuti kelas melalui dua grup, petugas memilih baris sesuai grup yang sedang diabsen.

## Menyiapkan dan menjalankan kelas

1. Buka **Kelas BOR** di ruang Admin (`/admin/bor`). Pilih anggota atau pengurus dari grup asalnya. Tetapkan petugas kelas dari profil yang menjadi pengurus aktif minimal satu grup asal dalam susunan kelas. Pengangkatan sebagai petugas diperiksa ulang saat kelas dibuka dan kehadiran disimpan.
2. Petugas kelas membuka `/portal/bor`, memilih kelas yang ditugaskan kepadanya dan membuka pertemuan. Pembukaan membekukan peserta dalam satu sesi per grup asal.
3. Baca nama orang dan nama grup sebelum memberi status. Jika Rani tampil untuk grup A dan grup B, memberi status Hadir pada baris A hanya mengubah kehadiran Rani di A. Catat baris B sesuai keadaan pertemuan.
4. Untuk pertemuan semester, BPE atau Super Admin meninjau angka masing-masing grup pada [laporan anggota](absensi-anggota.md). Perubahan susunan kelas berlaku bagi pertemuan selanjutnya. Petugas kelas hanya dapat bekerja pada penugasan yang masih berlaku. Pengurus grup asal perlu penugasan kelas untuk mencatat BOR.

## Pertemuan yang keliru

Super Admin meninjau sasaran melalui `/admin/pertemuan`, kemudian membatalkan pertemuan yang keliru dengan alasan. Pembatalan menyimpan waktu, petugas, alasan dan catatan lama. Bandingkan sesi grup asal serta keluaran semester seusai pembatalan. [Prosedur pertemuan dan QR](pertemuan-qr.md).

## Data

`bor_class` menyimpan kelas. `bor_class_member` merujuk satu `profile_group.id`, sementara `bor_class_officer` merujuk profil petugas kelas. Pertemuan BOR tersimpan di `sk_meeting`, terhubung ke sesi per grup lewat `absensi_sesi.meeting_id`. Peserta menyimpan `absensi.source_profile_group_id`. Relasi asal, sesi per grup dan status hadir merupakan tiga hal yang perlu dicocokkan ketika menindaklanjuti kehadiran seseorang.

Skema Event umum (`event_type`, `event` dan `event_group`) tetap menjadi bagian tersendiri. Kelas dan pertemuan BOR memiliki alur operasional seperti di atas. [Kasus integrasi dan UAT](../qa/bor-pertemuan-qr.md).

Untuk BOR, roster mengambil relasi anggota/pengurus yang dipilih dan menyimpan grup asal saat sesi dibuka. Guru atau pengurus disertakan sesuai peran dan pemisahan laporan mengikuti kebijakan grup asal. Pada tipe anak, daftar pilihan hanya menawarkan relasi sumber aktif bagi pengurus atau peserta yang dikenali sebagai anak dari penanda profil, peran profil Anak atau relasi keluarga Anak. Perubahan tipe grup dapat membuat pilihan lama perlu diperiksa sebelum sesi berikutnya. BOR tidak menambahkan keluarga atau tamu otomatis. Pembuatan QR massal menolak profil rangkap lintas grup sasaran. Pada kelas BOR, dua relasi sumber untuk profil yang sama memang dapat diabsen sendiri-sendiri. Apabila pilihan kelas menjadi tidak aktif atau tidak memenuhi syarat, Super Admin perlu memeriksa daftar sebelum pertemuan dibuka.

Layanan `changeBorClass`, `startBorMeeting`, `readBorMeeting` dan `saveBorMarks` berada di `src/bor/service.ts`. Untuk menelusuri kelas, buka `/portal/bor/[id]`. Rincian pertemuan berada di `/portal/bor/sesi/[id]`. Pada Admin, pengaturan kelas ada di `/admin/bor/[id]`.
