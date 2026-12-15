# Kontrak antarmuka Eunike

Gunakan [OpenAPI](openapi.json) untuk dua unduhan HTTP yang ditulis di App Router dan [katalog aksi](server-actions.md) untuk perubahan data melalui UI. Versi dokumen OpenAPI mencatat kontrak yang didokumentasikan, tanpa menetapkan versi produk. Tidak ada prefix `/api/v1` atau router CRUD generik di distribusi ini.

## Ekspor SK

Kedua unduhan menerima GET tanpa parameter. Sesi browser harus aktif, kewajiban mengganti sandi harus tuntas, dan aktor memiliki peran portal BPE atau admin. Guard mengarahkan pengguna tanpa sesi ke login dengan tujuan kembali ke halaman modul, pengguna dengan sandi awal ke `/password`, dan pengguna dengan peran yang tidak sesuai ke `/masuk/admin?e=akses`. Kesalahan basis data tidak dipetakan ke skema respons JSON oleh kedua handler.

| Rute | Nama berkas | Aturan pembentukan baris |
|---|---|---|
| `/admin/export` | `rekap-calon-sk-YYYY-MM-DD.csv` | Satu pasangan data per pendaftaran. Pencocokan memakai relasi Visi Misi dua arah. Visi Misi yang belum terpakai ditambahkan. Anak/referensi digabung dalam kolom, wawancara terakhir dipilih dari jadwal urut waktu menurun. |
| `/admin/absensi/export` | `absensi-calon-sk-YYYY-MM-DD.csv` | Sesi diurutkan berdasarkan waktu mulai menaik. Di dalam sesi, pasangan diurutkan dengan nama suami. Rekaman yang belum ada diwakili satu baris untuk sesi kosong. |

Kedua handler menulis CSV UTF-8 dengan BOM, koma, CRLF, `Content-Disposition: attachment` dan `Cache-Control: no-store`. Nama berkas menggunakan tanggal UTC. Waktu sesi absensi diformat untuk Asia/Jakarta. Daftar `x-csv-columns` pada spesifikasi mengikuti urutan keluaran aktual.

## Unduhan Excel Ruang Admin HRD

Di `/admin/hrd`, server memeriksa peran HRD sebelum mengirim data tahun pilihan ke halaman. Komponen `HrReport` mengunduh rekap bulanan sebagai satu lembar Excel (.xlsx) dengan departemen dan kategori sesuai filter yang sedang tampil. Struktur kolom dan contoh rekonsiliasi dapat dilihat pada [panduan HRD](../modules/cuti.md#rekap-bulanan-dan-ekspor-excel). File dibentuk di peramban.

## Server Actions dan penanganan kesalahan

Alur publik Visi Misi, pendaftaran dan isian memakai `FormState` yang dapat berisi `ok`, `fieldErrors`, `error`, atau `successPath`. Komponen `FormRenderer` menggunakan hasil tersebut untuk navigasi atau menampilkan kesalahan. Aksi `kirimDU` mengalihkan halaman setelah simpan. Banyak aksi admin SK berhenti untuk masukan yang tidak valid dan memanggil `revalidatePath` setelah perubahan. Beberapa aksi mengembalikan kode hasil melalui parameter URL. Perilaku ini relevan ketika memperbaiki umpan balik kepada pengguna.

Aksi HR lazimnya mengembalikan `Result<T>` dengan `ok`, `message`, dan opsional `data`. `src/hr/actions/common.ts` mengubah `BusinessError` menjadi pesan domain, menangani konflik unik PostgreSQL (`23505`) secara khusus, dan memberi pesan umum untuk kesalahan lain. `downloadAction` mengembalikan data lampiran sebagai base64 setelah pengecekan akses ke permohonan.

## Memelihara kontrak

1. Baca guard, handler atau aksi, pemanggil UI, dan layanan yang dipakai. Periksa cakupan data per aktor.
2. Untuk perubahan ekspor, perbarui spesifikasi dan uji nama berkas, urutan header, baris kosong, pengutipan CSV serta perilaku login. Gunakan data sintetis.
3. Untuk aksi, perbarui inventaris fungsi beserta perubahan input, hasil, kesalahan, guard dan lingkup objek. Uji dari formulir terkait.
4. Untuk integrasi luar, catat kontrak HTTP tersendiri bila benar-benar diperlukan. ID internal Server Actions mengikuti build Next dan tidak dijanjikan kepada klien eksternal.

## Halaman Admin dengan pencarian

`/admin/akun?role=anggota` dan `/admin/keluarga?q=…&page=2` adalah halaman HTML server-rendered yang membutuhkan izin Super Admin. Direktori keluarga menyediakan navigasi GET untuk keluarga dan anggota. Tidak ada endpoint ekspor atau mutasi keluarga. Formulir keanggotaan dan perubahan status katalog tetap memakai [aksi server](server-actions.md).

## Pelaporan admin

Pada /admin/export, parameter opsional pendaftaran menerima semua atau satu status pendaftaran. Rekap terfilter hanya mencakup pendaftaran. Nilai di luar daftar menghasilkan HTTP 400.

## Pengajuan keluarga SK

[Kontrak aksi dan parameter](server-actions.md) memakai rute portal `/portal/pendaftaran-anak` untuk keluarga lama. ID pengaju dan keluarga tidak pernah diambil dari input. Server memeriksa sesi untuk Visi Misi Member, pendaftaran, jawaban individu dan daftar ulang. Respons progres tidak berisi token atau catatan internal BPE. [Aturan Tahap 0](../qa/tahap-0.md).
