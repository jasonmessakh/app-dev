# Inventaris komponen bersama

Setiap baris menunjuk sebuah berkas. Kolom batas eksekusi menandai deklarasi eksplisit `"use client"`; modul tanpa deklarasi dapat dipakai dari subtree klien bila kompatibel. Komponen lokal yang hanya berlaku pada satu halaman tetap dapat ditemukan lewat [sumber halaman](pages.md).

| Berkas relatif terhadap `src/` | Ekspor antarmuka | Batas / tugas |
|---|---|---|
| components/brand-shell.tsx | BrandShell | Logo, tujuan beranda, slot actions dan footer. |
| components/mobile-shell.tsx | MobileShell dan MobileIcon | Sesi pengguna, pembungkus mobile bermerek, navigasi Beranda/Kalender/Profil dan akses profil. |
| components/upcoming-agenda.tsx | UpcomingAgenda | Agenda Berikutnya dari sumber kalender personal. |
| components/staff-shell.tsx | StaffShell | Async server. Sesi, kelengkapan sandi, profil, peran, kelompok menu dan header. |
| components/staff-navigation.tsx | StaffNavigation, tipe NavItem dan NavGroup | Klien. Pilihan modul dan lokasi aktif berdasar URL. Menu Pengaturan aplikasi berisi Akun & Peran dan Pengaturan. Kartu Direktori Keluarga tersedia di pemilih modul Super Admin. |
| components/admin-mobile-menu.tsx | AdminMobileMenu | Klien. Menu responsif yang ditutup saat rute atau kueri berubah. |
| components/bottom-nav.tsx | BottomNav | Klien. Tab formulir keluarga dan bantuan memakai sessionStorage. |
| components/form-renderer.tsx | FormRenderer | Klien. FormDef menjadi langkah, field, aturan tampil, default, draf, kesalahan dan submit. |
| components/answer-list.tsx | AnswerList, Panel | Tampilan jawaban yang dikelompokkan serta panel rincian. |
| components/logout-button.tsx | LogoutButton | Klien. Konfirmasi native lalu panggil aksi keluar. |
| components/sw-register.tsx | SwRegister | Klien. Pendaftaran worker di produksi. |
| app/admin/ui.tsx | PageTitle, Card, Badge, Table, Td, inputCls, btnCls, btnGhost, btnDanger, nameLinkCls, detailLinkCls | Komponen admin. Gunakan nameLinkCls untuk nama objek dan detailLinkCls untuk aksi baris seperti Detail, Kelola atau Isi absen. Lihat [panduan perilaku](Pedoman_UI_UX_Admin.md). |
| app/admin/field-label.tsx | FieldLabel | Membungkus kontrol SK dengan label yang tetap terlihat setelah diisi. |
| app/globals.css | .admin-text-action, .admin-disclosure | Pola tindakan teks sekunder dan summary untuk konteks Admin. Periksa perilaku pada komponen yang juga dipakai portal HP. |
| hr/components/action-form.tsx | ActionForm | Klien. Status sibuk, hasil aksi, preview opsional, navigasi atau refresh. |
| components/admin-sort.tsx | SortLink, SortMenu | Indikator dua panah pada judul kolom, sorotan arah aktif, hover abu-abu dan fokus keyboard. |
| hr/components/type-durations.tsx | TypeRuleForm | Kartu editor jenis, aturan dasar, batas bukti dan tanggal, potongan saldo serta nilai rekap untuk tiap durasi. |
| hr/components/admin-config.tsx | Department, PolicyForm, TypeForms, CalendarForms, MandatoryForm | Form kebijakan, aturan jenis pengajuan, kalender dan cuti wajib. |
| hr/components/button.tsx | Button | Varian tombol dan ukuran HR. |
| hr/components/component-card.tsx | ComponentCard | Kartu dengan judul, deskripsi dan children. |
| hr/components/download.tsx | Download | Klien. Status penyiapan dan unduhan lampiran melalui aksi terotorisasi. |
| hr/components/employee-editor.tsx | EmployeeEditor | Klien. Form satu akun, tanggal mulai/akhir bekerja, atasan dan peran HR. Akhir masa kerja dapat dikosongkan. |
| hr/components/fields.tsx | fieldClass, Field, Select, Notice, Check | Komponen isian, pesan dan checkbox untuk formulir HR. |
| hr/components/hr-report.tsx | HrReport | Klien. Filter departemen/kategori, rekap per pegawai dengan tiga kolom per bulan, detail harian dan unduhan Excel berkelompok menurut departemen. |
| hr/components/request-form.tsx | RequestForm | Klien. Input, preview, kirim, bukti, kunci pengajuan dan fingerprint hasil hitung. |
| app/hr/(portal)/page.tsx | Dashboard, BalanceCard | Ringkasan pribadi, rincian saldo buka-tutup dan empat riwayat terbaru dalam MobileShell. |
| hr/components/request-decisions.tsx | RequestDecisions | Tombol penarikan satu langkah untuk pemilik. Tindakan lain memakai pilihan dan alasan yang diperiksa server. Menyegarkan detail setelah upaya keputusan. |
| hr/components/request-pagination.tsx | RequestPagination | Tautan halaman untuk riwayat pribadi dan antrean HP. |
| hr/components/request-list.tsx | RequestList, Status | Daftar permohonan, tautan rincian dan label status. |

## Kontrol absensi Balita

Tampilkan nama anak bersama pilihan kehadirannya dan hubungan keluarga yang tercatat pada sesi. Orang tua yang sama pada dua saudara memakai satu status. Beri nama kontrol tamu sesuai anak dan sediakan tindakan eksplisit untuk menghapus tamu sebelum koreksi yang bertentangan. Laporan menampilkan penyebut dan kelengkapan pada bagian peserta yang dinilai. Uji fokus keyboard, label, galat dan ukuran ponsel menurut [skenario absensi](../qa/absensi-keluarga.md).

## Pemindai dan daftar kelas

Letakkan tindakan pindai pribadi di tengah navigasi bawah portal HP. Pesan pada halaman pindai perlu membedakan hasil tersimpan, pengulangan dan penolakan. Pada BOR gunakan nama orang beserta grup asal agar dua baris untuk nama yang sama dapat dibedakan oleh petugas. Pada form pembatalan pisahkan peninjauan pertemuan, isian alasan dan konfirmasi. [Skenario perangkat dan akses](../qa/bor-pertemuan-qr.md).
