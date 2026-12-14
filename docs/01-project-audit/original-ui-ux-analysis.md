# Audit UI/UX sumber awal

Inspeksi statis menemukan 37 pola halaman, 9 layout dan dua handler CSV di App Router. Browser keluarga memakai satu kolom bermerek yang juga digunakan pada login dan akun pribadi. Halaman internal memakai navigasi konteks dengan menu mobile dan sidebar desktop. Halaman akun dan perubahan sandi memilih pembungkus sesuai sesi.

| Temuan | Bukti | Status dan dampak |
|---|---|---|
| Navigasi SK dan HR berbagi shell internal dan identitas akun. | `src/components/staff-shell.tsx`, `staff-navigation.tsx`, `src/app/portal/page.tsx` | CONFIRMED. Menambah peran dapat mengubah tujuan awal, daftar module, dan menu secara berbeda. |
| Banner bantuan tentang penyimpanan draf lebih luas dari implementasinya. | `src/app/(user)/bantuan/page.tsx`, `src/components/form-renderer.tsx`, `src/app/(user)/daftar-ulang/[token]/page.tsx` | CONFIRMED. Form daftar ulang berdiri sendiri. Draf FormRenderer berisi nilai yang diubah lewat state, sedangkan file dipilih lagi setelah reload. |
| Beberapa fungsi menampilkan kontrol kepada orang yang tidak berwenang mengubahnya. | Aksi admin di `src/app/admin/setting/form/actions.ts` dan tampilan draf di `src/app/admin/setting/form/[code]/page.tsx` | CONFIRMED pada kode. Uji pengalaman BPE saat melihat draf, lalu bandingkan dengan superadmin. |
| Kartu pemeliharaan pada portal staf selalu ditampilkan, tetapi halamannya memeriksa peran interviewer/karyawan portal atau admin. | `src/app/(staff)/staf/page.tsx` dan `staf/maintenance/page.tsx` | CONFIRMED. Pengguna yang hanya memiliki penugasan HR dapat mengalami pengalihan akses. |
| Halaman publik, navigasi dan unduhan memiliki logika browser. | `src/components/bottom-nav.tsx`, `public/sw.js`, `src/hr/components/download.tsx` | NEEDS_CONFIRMATION untuk kompatibilitas peramban, aksesibilitas dan hasil visual di perangkat target. |

Daftar per berkas, termasuk rute dinamis dan redirect, tersedia di [inventaris halaman](../ui-ux/pages.md). Lihat [komponen](../ui-ux/components.md) serta [aturan tampilan dan skenario uji](../ui-ux/design-and-navigation.md).
