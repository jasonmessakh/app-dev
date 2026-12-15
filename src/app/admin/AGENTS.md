# Administrasi SK dan akun

Ikuti AGENTS.md di akar proyek. Untuk layar administrasi, gunakan [Pedoman UI/UX Admin](../../../docs/ui-ux/Pedoman_UI_UX_Admin.md) dan pola kontrol bersama. Bedakan perlakuan Admin dari tampilan portal pada komponen yang dipakai bersama.

1. Layout admin memakai requireAdminPortal untuk Admin BPE, Admin HRD dan Super Admin. Periksa kembali kewenangan SK, HRD atau Super Admin pada setiap operasi yang relevan. Ikuti guard spesifik masing-masing action dan export. Kode peran profil karyawan untuk HR berbeda dari nama peran portal lama karyawan.

2. Gunakan /admin/akun untuk pengelolaan akun oleh Super Admin. Aktivasi oleh BPE dapat menyiapkan akun Member orang tua serta mempertahankan identitas dan sandi Staff yang sudah cocok. Untuk perubahan SK, hubungkan alur Visi Misi, jadwal wawancara, keputusan, daftar ulang dan aktivasi lewat status dan ID yang sudah digunakan. Telusuri src/lib/sk-activation.ts saat alur memengaruhi keluarga lama.

3. Absensi di folder ini menghubungkan sesi dengan registration_sk_id. Pertahankan indeks unik per pendaftaran/sesi dan hak hapus khusus admin. Perubahan CSV harus menguji header, BOM, nilai kosong, karakter kutip dan guard ekspor.

4. Gunakan src/app/admin/ui.tsx bersama StaffShell. Jika menambah navigasi, periksa pemilih layanan serta menu seluler; sertakan pemanggilan URL langsung saat uji izin.

## Peninjauan pengajuan Member

Pada Visi Misi dan detail pendaftaran, arahkan keluarga lama ke portal dan undangan individu ke penerimanya sendiri. Panel aktivasi tidak boleh mengganti ID keluarga pengaju, memilih ulang grup pribadi orang tua atau melengkapi login melalui alur anak tambahan. Uji peninjauan di layar HP dan desktop. [Skenario Tahap 0](../../../docs/qa/tahap-0.md).
