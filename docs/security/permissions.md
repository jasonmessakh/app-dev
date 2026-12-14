# Matriks izin dan lingkup data

**CONFIRMED melalui inspeksi kode distribusi.** Baris menjelaskan izin yang diperlukan per operasi. Pengguna bisa memiliki beberapa peran. Nama “karyawan” dalam peran portal berarti petugas BPE/SK, sedangkan peran profil `karyawan` memberi `KARYAWAN` pada HR. Hak satu modul tidak diwariskan otomatis ke modul lain.

| Kewenangan | Asal | Pintu dan batas |
|---|---|---|
| Super Admin | `admin` pada akun lama atau `superadmin` pada profil | Administrasi aplikasi, kalender lintas modul dan pengelolaan akun. Operasi HR tetap menilai penugasan yang diminta pada layanan tersebut. |
| Admin BPE | `karyawan` pada peran portal lama atau `admin_bpe` pada profil | Kelompok Admin. Administrasi SK seluruh cabang di desktop; pintasan absensi calon SK di bagian Member pada HP. Bagian Staf memerlukan peran profil `karyawan`. |
| Admin HRD | `hrd` pada profil | Kelompok Admin. Antrean keputusan lintas unit di HP, laporan HRD dan kalender HR di desktop. Akses personal pegawai memerlukan data/penugasan kepegawaian yang sesuai. |
| Pewawancara SK | `interviewer` pada akun atau `pewawancara` pada profil | Pelayanan Member, jadwal milik akun yang ditunjuk. Pegawai yang juga mendapat tugas ini memiliki satu identitas. |
| Member dan petugas lain | Peran anggota, pegawai atau atasan yang ditautkan | Portal mobile menurut tugas. Hanya atasan dengan otoritas yang sesuai dapat memutus permintaan. |

Kedua pintu mobile memakai Home yang sama. Pada login Admin, pengecekan hak dilakukan sebelum pemberian sesi. Akses ke halaman, aksi, objek data, ekspor dan rincian HR diperiksa kembali di server. Scope kalender dijelaskan dalam [kontrak akses agenda](../calendar.md).

`effectivePortalRoles` mengambil union peran portal lama dengan hasil pemetaan profil. `hr_account_directory` mengambil kode HR dari profil yang terhubung ke akun. ID aktor HR adalah ID profil, sedangkan identitas pegawai adalah `hr_employee.id`. Lihat `src/lib/portal-roles.ts`, `src/lib/auth.ts`, `drizzle/hr-directory.sql`, `src/hr/auth.ts`.

## Portal, penerimaan dan administrasi SK

| Operasi | Siapa yang diperiksa | Lingkup dan sumber |
|---|---|---|
| Buka dan kirim Visi Misi atau pendaftaran | Publik | Definisi formulir versi aktif dan aturan cabang. `src/app/(user)/visi-misi`, `pendaftaran` |
| Isi orang tua atau referensi | Pemegang token yang cocok | Hanya jika isian belum ditandai selesai. `src/app/(user)/isi/[token]` |
| Baca, koreksi dan kirim daftar ulang | Pemegang token yang cocok | Pemegang token hanya dapat menyimpan grup aktif yang tipenya diizinkan untuk orang tua atau anak terkait, hingga keluarga diaktifkan. `src/app/(user)/daftar-ulang/[token]` |
| Lihat akun sendiri, ubah sandi | Sesi akun aktif | Ganti sandi mensyaratkan sandi lama. `src/app/profil`, `src/hr/actions/auth.ts` |
| Lihat administrasi SK dan ekspor data | BPE atau admin | Cakupan list/rekap pada rute, tanpa filter pemilik di handler CSV. Periksa guard SK di halaman dan kedua `export/route.ts`. Layout Admin bersama juga memuat HRD. |
| Putuskan pendaftaran, jadwalkan/batalkan wawancara | BPE atau admin | Periksa status yang diterima dan kelayakan pewawancara saat penjadwalan. `src/app/admin/pendaftaran/actions.ts` |
| Lihat/detail dan catat hasil wawancara | Pewawancara atau admin | Pewawancara hanya untuk jadwal yang ditugaskan ke akun tersebut. Super Admin dapat mengakses semua jadwal melalui /admin/wawancara. Di HP, catatan dibatasi pada penugasan pribadi. `src/app/(staff)/wawancara` |
| Buat daftar ulang dan aktifkan keluarga | BPE atau admin | Pembentukan formulir mensyaratkan calon diterima. Aktivasi menyimpan akun pelaku. `src/app/admin/daftar-ulang/actions.ts`, `src/lib/sk-activation.ts` |
| Buat sesi dan simpan presensi SK | BPE atau admin | Upsert per pasangan per sesi. Penghapusan sesi khusus admin. `src/app/admin/absensi/actions.ts` |
| Lihat, catat dan salin komitmen persembahan | Admin BPE atau Super Admin | Halaman desktop memeriksa hak lihat sebelum membaca profil anak. Kedua aksi memeriksa kembali hak penulisan untuk profil dan periode. `src/app/admin/persembahan/actions.ts` |
| Lihat pengaturan dropdown/form | Admin BPE atau Super Admin | Daftar dan detail pengaturan memeriksa hak pada halaman sebelum membaca data. Mutasi dropdown, draf dan versi memerlukan Super Admin pada aksi. `src/app/admin/setting` |
| Kelola akun dan peran portal | Super Admin | Proteksi pencabutan admin sendiri/terakhir di `src/db/portal-account.ts`. Halaman pegawai terkait juga meminta `pageUser("SUPERADMIN")`. |

## HR dan cuti

`requireUser` memeriksa sesi, profil, aktor aktif, penugasan dan kewajiban mengganti sandi. `employee_id` wajib pada jalur umum dan tindakan HR, kecuali pemanggilan guard secara eksplisit untuk SUPERADMIN. `pageUser` menyediakan perilaku navigasi untuk halaman. SUPERADMIN tidak mendapat seluruh hak operasional HR hanya dari namanya.

| Operasi | Izin atau kondisi | Sumber |
|---|---|---|
| Baca saldo, riwayat dan statistik sendiri | Aktor HR dengan pegawai. Setiap kueri dibatasi ke ID pegawai sesi. Pemberitahuan memakai ID penerima dari profil sesi. | `src/app/hr/(portal)/page.tsx`, `src/hr/queries.ts` |
| Pratinjau dan kirim permohonan | KARYAWAN dengan pegawai | `src/hr/actions/leave.ts`, `src/hr/leave-service.ts` |
| Badge dan antrean keputusan HP | ATASAN_1 berdasarkan assigned_approver yang tersimpan pada permohonan, atau HRD lintas departemen. Keduanya memerlukan pegawai, mengecualikan pemohon sendiri dan hanya menghitung PENDING serta CANCEL_REQUESTED. | `src/app/hr/(portal)/approval/page.tsx`, `src/hr/queries.ts`, `canReview` |
| Lihat seluruh daftar HRD dan laporan tahunan | HRD dengan pegawai | `src/app/admin/hrd/page.tsx`, `src/hr/queries.ts` |
| Detail dan lampiran | Pemilik, HRD, atau ATASAN_1 yang ditugaskan | `requestDetail`, `downloadAction`, `src/hr/domain.ts#canReview` |
| Tarik atau minta pembatalan | Pemilik. Tombol Batalkan permohonan langsung menarik permohonan pribadi yang PENDING dan mencatat WITHDRAWN. Pembatalan untuk PERSONAL yang APPROVED dan tanggal mulai belum lewat | `src/hr/leave-service.ts#decide` |
| Setujui/tolak pengajuan atau pembatalan | HRD atau ATASAN_1 yang ditugaskan, dan pelaku berbeda dari pemohon. Periksa versi dan status. Keputusan HRD wajib disertai alasan | `src/hr/domain.ts#canReview`, `src/hr/leave-service.ts#decide` |
| Tetapkan aturan, kalender, kuota tahunan dan cuti wajib | SUPERADMIN, melalui verifikasi di aksi admin HR | `src/hr/actions/admin.ts`, `src/hr/admin-service.ts` |
| Kelola kepegawaian dari akun yang sudah ada | SUPERADMIN | `accountAction` mempertahankan status SUPERADMIN lama. Kode mengecek atasan aktif, siklus dan admin terakhir. |
| Tugas ATASAN_2 | Peran tersedia dalam direktori HR | Kode `canReview` belum memberi hak persetujuan untuk ATASAN_2 saja. Hak baca sendiri mengikuti guard umum. |

Pada `decide`, pemeriksaan pemilik atau kewenangan pemeriksa berlangsung sebelum pemeriksaan versi. Pelaku di luar cakupan mendapat pesan yang sama seperti ID yang tidak ditemukan. Pelaku berwenang yang mengirim versi lama diminta memuat ulang status.

**NEEDS_CONFIRMATION.** Pemilik produk perlu memutuskan apakah BPE boleh melihat halaman konfigurasi, apakah persetujuan tingkat dua akan dikembangkan, dan jangka retensi berkas ekspor. Sampai kebijakan tersebut diputuskan, matriks mengikuti guard saat ini.

## Absensi Anggota SK

Pengurus aktif hanya dapat mencatat sesi grup yang menjadi tanggung jawabnya. Admin BPE dan Super Admin dapat membaca dan mengekspor laporan semester. Super Admin mengelola alasan ketidakhadiran dan template pesan pendaftaran melalui Pengaturan.

## Manajemen Grup

Admin BPE dan Super Admin dapat membaca katalog serta mengubah keanggotaan individu. Super Admin memiliki kewenangan tambahan untuk mengubah grup, tipe dan penugasan pengurus. Penugasan aktif mengizinkan pencatatan absensi pada grup yang ditugaskan. Pemindahan anggota oleh BPE mempertahankan penugasan pengurus awal. [Rincian aksi dan cakupan](../modules/group.md).

## Direktori keluarga dan filter akun

Daftar `/admin/keluarga`, detail keluarga dan detail anggota memerlukan Super Admin sebelum pembacaan data. Portal Admin juga dipakai BPE dan HRD, sehingga akses ke layout saja belum memberi izin direktori. Detail anggota memeriksa pasangan keluarga dan profil di `profile_family`. BPE tetap dapat memproses aktivasi SK dalam alurnya sendiri. [Ruang lingkup data yang ditampilkan](../modules/keluarga.md).

Filter peran di `/admin/akun` mengubah daftar yang dibaca Super Admin. Mutasi akun dan editor pegawai tetap memakai pemeriksaan masing-masing. [Pemetaan peran lama dan peran profil](../modules/identitas.md).

## Penyuntingan biodata pribadi

Pada `/profil`, Member dan Staff menyimpan biodata hanya untuk profil yang tertaut dengan akun aktif mereka. Action membaca sesi dan layanan memeriksa kembali akun, kewajiban ganti sandi serta tautan profil dalam transaksi penyimpanan. Pengguna tidak dapat memilih ID target. Form dibatasi pada kolom dalam [panduan profil](../modules/profil.md). Email, role, kode anggota dan VA dikelola melalui proses administrasi. Pergantian sandi memverifikasi sandi saat ini dan mencabut seluruh sesi akun.

## Koreksi izin setelah persetujuan

Untuk izin pribadi 2/4 jam berstatus Disetujui, kewenangan hanya ada pada Atasan 1 yang ditugaskan dan bertindak sebagai pemberi persetujuan asli. Server memeriksa identitas pemeriksa, tanggal kejadian, versi, status permohonan dan konfigurasi jenis cuti. Kewenangan HRD untuk mengambil keputusan pada permohonan yang masih menunggu tetap terpisah dari koreksi ini. [Panduan pengguna](../qa/koreksi-izin-atasan.md).

## Kebijakan tipe, keluarga dan tamu absensi

| Operasi | Aktor dan cakupan |
|---|---|
| Mengubah kebijakan suatu tipe atau mengonfirmasi rekonsiliasi pendamping lama | Super Admin untuk seluruh UUID tipe, termasuk ketiga tipe SK anak resmi. Konfigurasi tersimpan mengesampingkan pengaturan awal. Server mengambil identitas pelaku dari sesi, memvalidasi tipe atau grup dan memeriksa otorisasi kembali pada tindakan. Admin BPE boleh memakai halaman katalog sesuai tugasnya. |
| Membuka sesi, membaca keluarga atau mengubah kehadiran dan tamu | Pengurus aktif pada grup aktif yang bersangkutan. ID grup, sesi, anak dan hubungan peserta dibatasi pada objek tersebut. Menjadi anggota, ayah, ibu atau tamu tidak memberikan hak mengisi daftar. |
| Membaca rekap semester, rincian keluarga dan unduhan Excel | Admin BPE dan Super Admin melalui halaman laporan. Akses portal HR dan penugasan grup semata tidak membuka laporan Admin. |

Gunakan kasus dua keluarga dan dua grup untuk menguji tautan langsung, permintaan yang memasukkan ID lintas sesi, hak yang telah dicabut dan akun dengan beberapa peran. Hasil pemeriksaan memakai tingkat akses efektif per tindakan.

## Kelas BOR, pertemuan massal dan pembatalan

| Aksi | Kewenangan efektif |
|---|---|
| Mengelola kelas BOR, peserta lintas grup, petugas kelas, pertemuan QR dan pembatalan | Super Admin. Hak Admin BPE untuk laporan semester tidak memberikan hak pengaturan baru. |
| Membuka pertemuan dan mengisi BOR | Super Admin atau petugas yang ditugaskan pada kelas dan masih mengurus sedikitnya satu grup asal yang aktif. Baris peserta harus termasuk dalam sesi dan kelas yang diakses. Penugasan pada grup asal saja tidak memberikan akses BOR. |
| Mencatat massal secara manual | Pengurus aktif hanya pada grup asal yang ditugaskan kepadanya, selama pertemuan masih dapat dicatat. |
| Pindai untuk diri sendiri | Pengguna portal yang masuk dengan profil terhubung dan tepat satu relasi aktif yang memenuhi roster beku serta aturan waktu pertemuan. Tampilan kode QR sendiri tidak membuktikan kewenangan. |
| Membaca angka semester | BPE atau Super Admin pada laporan grup. Baris dibatasi grup asal dan status pertemuan. |

Pembatalan memerlukan alasan. Riwayat mencatat waktu dan profil petugas. Petugas yang dicabut tugasnya, profil lain dalam keluarga, dan pengurus yang mencoba kelas lain harus diuji melalui URL langsung serta pengiriman tindakan server.
