# Inventaris API pada distribusi asli

**CONFIRMED melalui kode.** Distribusi berisi dua handler HTTP eksplisit dan 36 aksi server dalam 16 berkas. Kedua handler mendeklarasikan `dynamic = "force-dynamic"`. Sumbernya adalah ekspor bernama di dalam `src/app/**/route.ts` dan `src/**/*.{ts,tsx}` dengan direktif `"use server"`. Halaman App Router, aset publik, dan layanan SQL internal memiliki fungsi berbeda dan dihitung dalam inventaris masing-masing.

| Metode dan URL | Akses server | Data keluar | Sumber |
|---|---|---|---|
| GET /admin/export | `requireRole(["karyawan"])`, termasuk admin | Rekap Visi Misi, pendaftaran, anak, isian, referensi dan wawancara terbaru. 45 kolom | `src/app/admin/export/route.ts` |
| GET /admin/absensi/export | `requireRole(["karyawan"])`, termasuk admin | Sesi dan kehadiran calon SK. Sesi kosong menghasilkan baris “Belum diabsen”. 11 kolom | `src/app/admin/absensi/export/route.ts` |

| Lingkup aksi | Berkas | Jumlah aksi |
|---|---:|---:|
| Publik, tautan keluarga dan referensi | 4 | 4 |
| Login, logout dan catatan wawancara staf | 2 | 3 |
| Administrasi SK, akun, pengaturan dan form | 7 | 19 |
| HR, termasuk penggantian sandi portal | 3 | 10 |

Spesifikasi [OpenAPI](../api/openapi.json) memuat kedua handler beserta urutan kolom CSV. [Katalog aksi](../api/server-actions.md) mencantumkan satu baris per ekspor, masukan, izin, perilaku dan lokasi. [Panduan API](../api/README.md) menjelaskan integrasi dan penanganan kesalahan. Laporan baseline dan validasi akhir mencatat bukti eksekusi secara terpisah dari temuan kode.
