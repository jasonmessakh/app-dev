# Modul Kalender

Kalender menyatukan jadwal dari modul SK dan HR. Member atau Staff membuka tab **Kalender** di HP. Admin membuka **Kalender** dari beranda desktop. Untuk mengganti jadwal wawancara, BPE membatalkan jadwal lama lalu membuat jadwal pengganti di detail pendaftaran. Perubahan terlihat saat kalender mengambil data berikutnya.

| Tampilan | Kegunaan | Rute |
|---|---|---|
| Home | Melihat agenda terdekat dan membuka kalender pada tanggal yang dipilih. | `/portal` |
| Kalender HP | Membaca seluruh agenda pribadi, penugasan atau agenda tim pada bulan terpilih. Ketuk tanggal untuk menuju bagiannya di daftar. | `/kalender` |
| Kalender Admin | Melihat jadwal SK seluruh cabang untuk Admin BPE, ketidakhadiran pegawai untuk Admin HRD atau gabungan sesuai kewenangan. | `/admin/kalender` |

Pada kalender HP, anggota melihat penanda SK. Penugasan HR pada profil menambahkan penanda Kepegawaian. Pegawai yang hanya menjalankan tugas HR melihat Kepegawaian saja. Pada tanggal izin 2 atau 4 jam, detail agenda menyebut durasinya.

**Hubungan dengan modul lain.** Jadwal bersumber dari [wawancara](wawancara.md), [sesi absensi calon SK](absensi-sk.md) dan [cuti, izin, sakit](cuti.md). Kalender kerja dalam [pengaturan HR](pengaturan-hr.md) menentukan perhitungan hari kerja. Absensi anggota SK dibuat langsung oleh pengurus saat pertemuan dan tidak menghasilkan agenda kalender.

**Saat menambah atau mengubah sumber jadwal.** Perbarui panduan modul pemilik dan [kontrak kalender](../calendar.md). Kontrak itu memuat sumber resmi, kondisi tampil, batas akses, rincian yang boleh dibagikan, periode penyegaran dan pengujian untuk modul baru. [Matriks izin](../security/permissions.md) menjelaskan kewenangan masing-masing peran.

**Pemeriksaan.** Ubah satu jadwal pada modul asal lalu periksa Home, kalender HP dan kalender Admin dengan akun yang berwenang. Uji juga akun di luar cakupan dan pengalihan tugas. Bukti eksekusi serta UAT yang masih diperlukan ada di [verifikasi portal dan kalender](../qa/portal-kalender.md).

Implementasi memakai `src/calendar/events.ts`, `src/calendar/domain.ts`, `src/calendar/calendar-view.tsx`, `src/calendar/refresh.tsx` dan `src/components/upcoming-agenda.tsx`. Suite sumber dan cakupan peran ada di `tests/calendar/calendar.integration.ts`.

Pemeriksaan lokal pada revisi 8 Desember 2026 merender komponen `CalendarView` dengan agenda sintetis. Daftar menampilkan dua agenda pada hari yang sama, agenda pada tanggal lain, jam WIB, tanggal kosong yang dipilih, serta kondisi bulan kosong. Detail harian Admin tetap menampilkan agenda untuk tanggal yang dipilih. Uji render mengisolasi sumber agenda dan penyegaran otomatis. Langkah penerimaan dengan akun sebenarnya tersedia di [QA portal dan kalender](../qa/portal-kalender.md).

## Pengurutan pada halaman Admin

Pada Kalender Admin, daftar agenda pada tanggal yang dipilih dapat diurutkan menurut modul, waktu, judul dan rincian. Kisi kalender tetap mengikuti tanggal. Pengurutan mempertahankan bulan, hari dan filter modul pada URL.

Beranda menampilkan **Agenda Berikutnya** sebelum pintasan Member dan Staf. Tautan **Lihat kalender** membuka kalender pribadi. [Panduan Beranda](../qa/portal-profil-direktori.md).

## Tampilan Admin, Desember 2026

Di kalender Admin, judul agenda yang mempunyai tujuan detail memakai pola tautan nama dengan umpan balik hover dan fokus. Agenda yang berupa informasi tetap teks. Uji pada tanggal dengan data dan periksa tujuan sesuai kewenangan. Kalender HP memakai pola navigasi personal.

## Agenda kelas BOR dan pertemuan massal

Kalender membaca satu pertemuan induk dari `sk_meeting` melalui `groupMeetings` di `src/calendar/events.ts`. Pertemuan BOR dan QR membatasi visibilitas menurut peserta dan penugasan, lalu dikeluarkan jika dibatalkan. Bandingkan kalender sebelum dan sesudah membatalkan pertemuan yang memiliki sesi untuk beberapa grup. [Aturan akses pertemuan](../calendar.md#kalender-pertemuan-bor-dan-qr).
