# Inventaris modul dan fitur sumber asli

Inventaris ini mengikuti dua proses utama yayasan, Pendaftaran Sahabat Kristus dan Cuti, Izin & Sakit, lalu menguraikan layanan pendukung serta embrio modul. Baris adalah unit dokumentasi; sebuah anak proses seperti wawancara tidak dihitung sebagai ERP terpisah. Bukti status berasal dari implementasi dalam arsip awal. Laporan baseline dan validasi akhir mendokumentasikan hasil eksekusi secara terpisah.

| Layanan | Status sumber | Cakupan dan dependensi | Bukti awal |
|---|---|---|---|
| [Pendaftaran Sahabat Kristus](../modules/pendaftaran-sk.md) | `IMPLEMENTED_UNVERIFIED` | Keluarga mengikuti Visi Misi dan menyampaikan keputusan. BPE menindaklanjuti permohonan sampai keputusan penerimaan. | `src/app/(user)/pendaftaran/actions.ts` |
| [Penjadwalan dan hasil wawancara SK](../modules/wawancara.md) | `IMPLEMENTED_UNVERIFIED` | Petugas menugaskan pewawancara pada satu registrasi. Pewawancara membuka detail penugasan untuk mencatat rekomendasi. | `src/app/admin/pendaftaran/actions.ts` |
| [Absensi sesi calon SK](../modules/absensi-sk.md) | `IMPLEMENTED_UNVERIFIED` | Petugas menandai kehadiran pasangan pendaftar pada sesi SK. Satuan pencatatannya adalah pendaftaran dan sesi. | `src/app/admin/absensi/[id]/page.tsx` |
| [Daftar ulang, keluarga dan aktivasi SK](../modules/aktivasi.md) | `IMPLEMENTED_UNVERIFIED` | Keluarga memeriksa kembali data calon anggota. BPE mengaktifkan profil, relasi keluarga, pilihan grup dan komitmen anak dalam satu transaksi. | `src/app/admin/daftar-ulang/actions.ts` |
| [Form Builder dan pilihan referensi SK](../modules/form-builder.md) | `IMPLEMENTED_UNVERIFIED` | Superadmin mengatur daftar pilihan dan menerbitkan versi pertanyaan yang akan dibaca formulir keluarga. | `src/app/admin/setting/form/actions.ts` |
| [Komitmen persembahan anak](../modules/persembahan.md) | `IMPLEMENTED_UNVERIFIED` | BPE mencatat janji persembahan per anak per semester dan melihat total komitmen aktif. | `src/app/admin/persembahan/actions.ts` |
| [Identitas, akun, portal dan peran](../modules/identitas.md) | `IMPLEMENTED_UNVERIFIED` | Akun login menghubungkan akses publik, staf SK dan layanan HR melalui profil dan peran. | `src/lib/auth.ts` |
| [Direktori pegawai dan garis pelaporan](../modules/pegawai.md) | `IMPLEMENTED_UNVERIFIED` | Superadmin melengkapi akun yang sudah terdaftar dengan data pegawai, unit kerja dan peran operasional HR. | `src/app/admin/akun/[id]/pegawai/page.tsx` |
| [HR Cuti, Izin & Sakit](../modules/cuti.md) | `IMPLEMENTED_UNVERIFIED` | Pegawai memeriksa hari efektif dan saldo, mengirim pengajuan dan mengikuti keputusannya. Atasan dan HRD memiliki antrean pemeriksaan. | `src/hr/leave-service.ts` |
| [Kebijakan, kalender dan cuti wajib](../modules/pengaturan-hr.md) | `IMPLEMENTED_UNVERIFIED` | Superadmin menyiapkan jenis pengajuan, tahun kalender, hak tahunan dan batch cuti wajib yang dipakai perhitungan HR. | `src/app/hr/admin/[section]/page.tsx` |
| [Group dan keanggotaan](../modules/group.md) | `PARTIALLY_IMPLEMENTED` | Skema grup dan penulisan keanggotaan saat aktivasi SK sudah tersedia. Navigasi Group mengarah ke maintenance. | `src/lib/sk-activation.ts` |
| [Event dan BOR](../modules/event-bor.md) | `PARTIALLY_IMPLEMENTED` | Skema menyimpan event, kategori dan keikutsertaan grup. Definisi bisnis BOR di luar peta modul belum terkonfirmasi. | `src/db/schema.ts` |
| [Evaluasi staf](../modules/evaluasi.md) | `PARTIALLY_IMPLEMENTED` | Dua tabel menyediakan struktur evaluasi per semester. Implementasi pengguna berhenti pada lapisan skema. | `src/db/schema-hr.ts` |
| [Konseling](../modules/konseling.md) | `PLACEHOLDER` | Konseling tersedia sebagai nama layanan serta kode peran pada data referensi. | `src/app/(staff)/staf/page.tsx` |
| [Profil mandiri](../modules/profil.md) | `PLACEHOLDER` | Layanan Profil pada pemilih staf menampilkan maintenance. Halaman akun terbatas tersedia terpisah. | `src/app/portal/page.tsx` |
| [Keuangan penuh dan payroll](../modules/keuangan.md) | `NOT_IMPLEMENTED` | Inventaris menemukan kode finance dan komitmen persembahan. Modul transaksi keuangan atau payroll operasional belum ditemukan. | `src/app/admin/persembahan/actions.ts` |

**Interpretasi status.** IMPLEMENTED_UNVERIFIED berarti terdapat rute atau layanan nyata namun keseluruhan alur belum dibuktikan oleh pemeriksaan sumber ini. PARTIALLY_IMPLEMENTED menunjukkan bagian yang sudah digunakan atau hanya struktur data. PLACEHOLDER berlaku pada kartu yang membuka maintenance. NOT_IMPLEMENTED berarti tidak ditemukan alur dalam snapshot. Tidak ada bukti bahwa layanan yang direncanakan sudah diterapkan di luar arsip.

Lihat [kontrak lintas modul](../product/dependency-map.md) dan [skenario produk](../product/scope-and-acceptance.md). Setiap halaman modul menjelaskan aktor, layar, aksi, tabel, batas dan skenario penerimaannya.
