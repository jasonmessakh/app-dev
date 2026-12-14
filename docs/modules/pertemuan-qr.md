# Pertemuan massal dan pindai QR

Super Admin dapat menyiapkan satu pertemuan massal untuk satu tipe grup atau beberapa grup aktif. Peserta yang memenuhi syarat mencatat kehadiran dirinya menggunakan kode pertemuan. Pembuatan kelas BOR dan pencatatan absensi grup yang biasa memiliki pintu masuk masing-masing.

## Super Admin

1. Buka `/admin/pertemuan/qr`. Isi nama pertemuan, tanggal WIB, jam mulai dan jam akhir pada tanggal yang sama. Pilih apakah pertemuan dihitung pada laporan semester.
2. Pilih sasaran berdasarkan tipe atau grup aktif. Pada **Pilih grup tertentu**, gunakan **Cari nama atau tipe grup**. Centang grup pertama, ubah pencarian, lalu centang grup berikutnya. Penghitung menunjukkan seluruh pilihan. Grup yang disembunyikan oleh filter pencarian tetap disertakan. Sistem membentuk sesi sumber dan membekukan peserta untuk pertemuan tersebut. Jika satu profil muncul pada dua grup sasaran, pembuatan QR ditolak. Periksa grup yang dilaporkan lalu persempit cakupan atau selesaikan konflik keanggotaan. Saat memilih satu tipe, grup tanpa peserta yang memenuhi syarat dilewati dan dilaporkan. Saat memilih grup secara eksplisit, grup kosong memerlukan perbaikan pilihan. Seluruh sasaran kosong menggagalkan pembukaan. Sebelum membagikan kode, cocokkan judul, tanggal, dua jam pembatas dan grup sasaran.
3. Buka detail pertemuan untuk menampilkan QR pada waktu kegiatan. Pilih **Unduh QR (PNG)** bila kode yang sama akan ditayangkan di layar lokasi acara. Bila pertemuan keliru, periksa objek dalam `/admin/pertemuan` dan batalkan dengan alasan. Status pembatalan menghentikan penggunaan QR dan pencatatan lebih lanjut pada sesi tersebut.

## Peserta dan pengurus

Peserta masuk dengan akun yang terhubung ke profilnya, memilih pemindai di **tengah navigasi bawah HP**, kemudian memindai QR pertemuan. Server memeriksa kode, waktu WIB, status pertemuan, profil pemindai, relasi yang masih aktif serta daftar peserta yang dibekukan. QR memerlukan tepat satu baris yang cocok. Jika pembacaan data menghasilkan beberapa kecocokan, pemindaian ditolak. Minta pengurus memeriksa identitas dan grup asal.

Pemindaian berulang oleh peserta yang telah hadir mempertahankan satu kehadiran. Jika sebelumnya tercatat Tidak hadir, mintakan pemeriksaan kepada pengurus grup bersangkutan. Pemindaian menandai profil pemilik akun saja. Anak, pasangan atau anggota grup lain mempunyai catatan sendiri. Dalam sesi QR yang sama, pengurus dapat menggunakan pencatatan manual khusus untuk grup tempat ia bertugas.

## Rekap dan audit

`sk_meeting` menampung informasi pertemuan, jendela pindai dan pembatalan. Sesi per grup menyimpan identitas pertemuan induk. Pada semester yang memuat kegiatan massal dan pertemuan biasa, periksa grup asal, status **dihitung**, dan pembatalan sebelum mencocokkan hasil dengan Excel. Pertemuan batal tetap dapat ditelusuri. Simpan bukti penerimaan menggunakan akun dan kode sintetis. [Hak akses](../security/permissions.md) · [Kelas BOR](event-bor.md) · [UAT](../qa/bor-pertemuan-qr.md).

Pada halaman **Scan QR**, peserta dapat memilih **Buka kamera** atau **Pilih gambar QR**. Gambar PNG, JPEG atau WebP sampai 12 MB dibaca pada perangkat. Setelah izin kamera ditolak, gunakan pemilihan gambar atau minta pengurus memeriksa kehadiran pada grupnya. Anggota yang telah pindah sesudah daftar dibekukan tidak dapat memindai menggunakan relasi lama.

Untuk pembatalan, periksa pratinjau jumlah sesi, peserta dan kehadiran terdampak. Jika data telah berubah sejak pratinjau dibuka, muat ulang untuk melihat dampak terakhir. Pembatalan pertemuan induk berlaku pada semua sesi grupnya. Pembatalan satu sesi grup biasa berlaku pada sesi itu saja. Alasan, aktor, waktu serta dampak tercatat pada audit.

Pratinjau pembatalan menampilkan grup, sesi, peserta unik, status yang sudah diisi, kehadiran dan kunjungan. Alasan wajib diisi, maksimal 500 karakter. Petugas memeriksa pratinjau terbaru sebelum mencentang konfirmasi. Waktu buka termasuk dalam jendela pindai, sedangkan pada waktu tutup QR sudah tidak menerima presensi.

Layanan `qrMeetingCatalog`, `createQrMeeting` serta pemeriksaan pemindaian berada di `src/member-attendance/qr-meetings.ts`. Layanan `listAdminMeetings`, `previewMeeting` dan `cancelMeeting` berada di `src/member-attendance/meeting-admin.ts`.

Daftar Admin memuat 30 pertemuan per halaman. Cari judul pertemuan atau nama salah satu grup terdampak, pilih **Tanggal pertemuan (WIB)** bila diperlukan, lalu klik **Cari pertemuan**. Filter tetap berlaku ketika berpindah halaman atau membuka lalu menutup **Tinjau pembatalan**. Gunakan **Hapus filter** untuk kembali ke seluruh daftar. Pilih pertemuan yang tepat untuk membuka pratinjau, periksa jenis dan grup, lalu lakukan pembatalan hanya pada objek itu. Laporan grup, rincian semester dan Excel mengabaikan pertemuan yang telah batal. Tampilan riwayat grup tetap memberi label **Dibatalkan**.
