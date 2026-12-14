# Pedoman UI/UX Admin Eunike

**Edisi 2 · 11 Desember 2026**  
Panduan kerja untuk desainer, pengembang dan agen yang mengubah laporan, daftar, detail atau pengaturan Admin. Mulai dari tugas operator, misalnya menemukan satu keluarga, memeriksa angka rekap atau menyimpan aturan izin. Pilih komponen sesuai tugas itu.

## 1. Tentukan ruang kerja

| Tujuan | Gunakan |
|---|---|
| Administrasi di `/admin` dan turunannya serta Pengaturan Cuti di `/hr/admin` | Kerangka `StaffShell`, navigasi sesuai peran, huruf sistem dan palet operasional dalam pedoman ini. Aturan yang sama berlaku saat admin membuka halaman dari ponsel. |
| Masuk Admin dan ganti sandi Admin | Identitas logo Eunike dengan tampilan operasional. Pada rute ganti sandi bersama, pilih gaya menurut pintu masuk dan kewenangan sesi. |
| Formulir publik, portal Member dan layanan Staff | Ikuti pedoman yayasan, `BrandShell` atau `MobileShell` sesuai rute. Untuk komponen lintas portal, tentukan tampilan di wadah admin atau melalui pilihan dari pemanggil. |

Gunakan pemilih modul dan sidebar yang tersedia. Baca guard halaman sebelum menambah item navigasi. Pertahankan pemeriksaan hak di server pada detail, unduhan dan tindakan. Saat modul masih dalam pemeliharaan, tampilkan status beserta jalan kembali ke pemilih modul.

## 2. Bangun hierarki layar

- **Judul** menyebut tugas atau objek. Pada halaman detail, sediakan jalan kembali ke daftar atau modul induk. Pertahankan judul terlihat saat label panjang membungkus.
- **Daftar** menempatkan pencarian dan filter di atas hasil. Tampilkan jumlah atau rentang hasil bila tersedia. Tempatkan navigasi halaman di dekat tabel.
- **Laporan** menampilkan periode, cakupan data dan satuan. Letakkan unduhan dekat filter atau rekap yang diekspor. Sebutkan cakupan unduhan jika ada lebih dari satu pilihan.
- **Pengaturan** mengelompokkan isian terkait dalam satu formulir. Gunakan label yang tetap terlihat, tulis satuan pada label, dan letakkan bantuan di dekat isian. Tampilkan hasil simpan atau alasan penolakan di area yang sedang dikerjakan.
- **Layar sempit** membungkus filter dan tindakan menjadi beberapa baris. Tabel lebar bergulir di dalam wadahnya. Pastikan tombol terakhir dan kolom terakhir dapat dicapai.

| Unsur | Pilihan visual |
|---|---|
| Kanvas dan panel | Kanvas `bg-gray-50`, panel dan sidebar `bg-white`, garis `border-gray-200`. Kartu memakai `rounded-2xl`. Gunakan jarak bawaan `PageTitle`, `Card`, `Table` dan `Td`. |
| Huruf dan angka | Gunakan font sistem dan `text-gray-800`. Judul halaman memakai `text-2xl`, isi tabel `text-sm`. Rata-kanan angka yang dibandingkan dalam kolom dan tampilkan satuannya. |
| Aksi utama | Pakai `bg-blue-600`, teks putih dan `rounded-lg` untuk **Tampilkan**, **Cari** atau **Simpan aturan**. Tindakan teks memakai `text-blue-700`. Aksi baris memakai `rounded-md` dan `hover:bg-gray-100`. |
| Status dan tindakan berisiko | Pertahankan label seperti **Diterima**, **Ditunda**, **Ditolak** atau **Hapus**. Hijau, kuning, dan merah mendukung arti label. Warna modul pada ikon pemilih layanan boleh dipertahankan. |
| Kontras dan fokus | Targetkan rasio minimal 4,5:1 untuk teks biasa, 3:1 untuk teks besar dan indikator fokus terhadap warna di dekatnya. Gunakan `outline-blue-600` untuk fokus keyboard. Periksa keadaan normal, hover, fokus dan terpilih. |

## 3. Pilih interaksi yang tepat

| Kebutuhan | Pola yang digunakan |
|---|---|
| Membuka keluarga, anggota, grup atau profil | Gunakan tautan nama menuju ID objek. Teks biru dengan ruang klik di sekelilingnya. Saat hover, tampilkan latar netral dan bingkai tipis tanpa garis bawah atau pergeseran teks. Acuan: nama keluarga pada Direktori Keluarga. |
| Membuka rincian atau editor dari baris | Gunakan tautan berbingkai seperti **Detail**, **Kelola**, **Isi absen** atau **Data pegawai**. Beri nama aksesibel yang menyebut objek ketika beberapa baris memakai label identik. Pilih satu pintu utama per tujuan dalam sel atau baris yang sama. |
| Kembali, hapus filter, lihat lampiran atau unduh data | Tulis tindakan dan objeknya. Gunakan tautan untuk alamat tujuan dan tombol untuk perubahan di halaman. Berikan umpan balik hover/fokus pada kontrol. |
| Membuka panel | Gunakan `details/summary` atau tombol dengan status terbuka yang bisa dibaca alat bantu. Pertahankan akses lewat Tab dan keyboard. Untuk panel yang diwakili URL, gunakan tautan ke URL panel. |
| Mengubah data | Gunakan tombol dengan kata kerja yang sesuai. Bedakan tindakan simpan dari hapus. Pertahankan pesan konfirmasi, status sibuk dan validasi yang sudah menjadi bagian alur. |

Nama, aksi, tautan data dan pengurutan Admin memakai pola tanpa garis bawah dalam isi operasional. Tautan harus dapat dikenali sebelum disentuh. Pastikan urutan Tab mengikuti tampilan dan fokus keyboard terlihat di atas latar panel. Gunakan Enter untuk tautan dan Enter atau Spasi untuk tombol. Pastikan tombol sentuh dapat dipilih tanpa mengaktifkan kontrol tetangganya.

## 4. Urutkan dan bagi data per halaman

1. Aktifkan pengurutan hanya untuk kolom yang memang bisa diurutkan. Gunakan dua panah bertumpuk pada label. Kolom aktif menegaskan satu arah. Klik berikutnya membalik arah. Berikan `scope="col"` pada kepala kolom dan `aria-sort="ascending"` atau `"descending"` pada kepala kolom aktif.
2. Simpan filter dan arah urut ketika berpindah halaman. Pada daftar berhalaman, perubahan filter atau urutan kembali ke halaman pertama. Bila ada dua tabel yang dapat diurutkan sendiri, pisahkan parameter setiap tabel.
3. Untuk daftar baru yang dapat berisi ribuan data, filter dan urutkan seluruh hasil di server sebelum mengambil halaman. Gunakan ID sebagai urutan tambahan bila dua nilai sama. Uji nilai kosong, nama kembar, dan kelompok hasil terakhir. Portal yang sudah ada memiliki ukuran halaman sesuai kebutuhan masing-masing.
4. Bedakan keadaan **belum ada data** dari **hasil pencarian kosong**. Saat ada filter aktif, sediakan cara kembali ke seluruh hasil. Tunjukkan apakah berkas unduhan mencakup halaman, seluruh hasil tersaring atau rekap gabungan.

Contoh penggunaan komponen pada daftar keluarga:

```tsx
<Table head={["Nama keluarga", "Jumlah anggota"]}
  sort={{ query: params, fields: ["name", "memberCount"] }}>
  {families.map(family => (
    <tr key={family.id}>
      <Td><Link href={path + "/" + family.id} className={nameLinkCls}>{family.name}</Link></Td>
      <Td>{family.memberCount}</Td>
    </tr>
  ))}
</Table>
```

Halaman keluarga melengkapi contoh markup ini dengan pencarian, paginasi dan pesan hasil kosong.

## 5. Pertahankan keputusan per modul

| Layar acuan | Perilaku yang harus dipertahankan |
|---|---|
| Pendaftaran SK, `/admin/pendaftaran` | Tampilkan pasangan dan aksi **Detail** di ujung baris. Maksimal 50 pendaftaran per halaman. **Unduh CSV sesuai filter** mencakup semua halaman hasil tersaring. Rekap lengkap mencakup Visi Misi dan SK. |
| Direktori Keluarga, `/admin/keluarga` | Nama keluarga membuka keluarga menurut ID, termasuk saat dua keluarga bernama sama. Pencarian nama dan pengurutan jumlah anggota berlaku sebelum pembagian 20 keluarga per halaman. |
| Absensi Calon SK dan Absensi Anggota SK | Di `/admin/absensi`, **Isi absen** membuka sesi calon SK berdasarkan pendaftaran. Di `/admin/absensi-anggota`, **Tampilkan** memuat laporan anggota per grup dan semester. Nomor pertemuan membuka rincian sesi. Kontrol urut di sampingnya mengurutkan baris peserta. |
| Rekap bulanan HRD, `/admin/hrd` | Pertahankan desain laporan, kartu Cuti/Sakit/Izin, kelompok departemen dan kolom nama serta kepala tabel tetap. **Hanya Nama karyawan** yang diurutkan, A–Z atau Z–A di dalam setiap departemen. Kode, departemen dan nilai bulanan merupakan informasi. Filter, nilai dan cakupan ekspor tetap sesuai periode. Tabel harian memiliki kontrol terpisah. |

### Jenis Pengajuan

Di `/hr/admin/types`, tampilkan **Aktifkan jenis ini**, **Dasar hitung**, **Maksimal hari per permohonan**, **Wajib bukti jika lebih dari (hari)** dan **Batas mundur dalam hari**. Ambang bukti 0 berarti bukti opsional. Di bawah isian tersebut, tampilkan potongan saldo dan contoh dampak setiap durasi sebelum tombol **Simpan aturan**.

| Durasi yang diizinkan | Potongan saldo | Nilai di rekap untuk satu hari kerja yang disetujui |
|---|---|---|
| Setengah hari pagi atau siang | 0 atau 0,5 hari sesuai aturan jenis | 1 jika bebas potongan, 0,5 jika dipotong |
| 2 jam atau 4 jam | Selalu 0 hari | 1 |
| 1 hari penuh | 0 atau 1 hari sesuai aturan jenis | 1 |

Sehari penuh aktif secara bawaan dan dapat dinonaktifkan. Jenis yang aktif perlu sedikitnya satu durasi. Durasi parsial memakai satu tanggal. Hanya sehari penuh dapat mencakup beberapa tanggal, sesuai batas jenis pengajuan.

## 6. Serah terima modul

1. Baca [inventaris halaman](pages.md) dan [komponen](components.md). Mulai dari `src/app/admin/ui.tsx` untuk nama (`nameLinkCls`), aksi Detail (`detailLinkCls`), tombol, kartu dan tabel. Di dalam `.staff-shell`, pakai `.admin-text-action` untuk tindakan teks sekunder dan `.admin-disclosure` untuk `summary`. Gunakan `src/components/admin-sort.tsx` dan `src/lib/admin-sort.ts` untuk pengurutan. Rujuk [dokumen HR](../qa/durasi-izin-dan-portal.md) untuk logika pengajuan dan laporan.
2. Uji alur dengan data sintetis pada desktop dan ponsel. Coba hover, Tab dan Enter, nama panjang, hasil kosong, lebih dari satu halaman, filter lalu buka detail dan kembali. Coba akses langsung menggunakan peran yang berhak dan yang dibatasi. Untuk laporan, cocokkan angka layar dan unduhan. Untuk pengaturan, simpan lalu buka ulang nilai.
3. Perbarui panduan modul sesuai [aturan sinkronisasi](../development/documentation-sync.md). Saat menambah pola bersama, ubah pedoman ini dan PDF pendamping. Untuk setiap rilis, catat rute, peran, ukuran layar, hasil aktual dan batas uji di [catatan implementasi](../qa/implementasi-pedoman-admin.md).

Pedoman ini menyatakan rancangan dan kriteria penerimaan. Catatan implementasi memisahkan bukti per rilis dari skenario yang masih perlu dijalankan.
