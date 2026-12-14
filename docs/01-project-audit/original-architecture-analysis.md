# Audit arsitektur sumber awal

**CONFIRMED.** Source menggabungkan portal keluarga SK, panel BPE, wawancara, identitas bersama dan HR pada satu aplikasi Next dan satu database PostgreSQL. Frontend serta backend dijalankan oleh proses Next. Dua endpoint unduh eksplisit berjalan berdampingan dengan Server Actions. Data HR menggunakan view yang menjembatani akun, profil dan pegawai. Docker memisahkan tahap build, rilis schema dan layanan web.

| Bukti | Kesimpulan dan konsekuensi |
|---|---|
| `src/app/(user)/layout.tsx`, `src/app/admin/layout.tsx`, `src/app/hr/(portal)/layout.tsx` | Layout mengatur navigasi dan akses awal. Pindah folder dapat mengubah rute, guard dan shell sekaligus. |
| `src/lib/portal-roles.ts`, `drizzle/hr-directory.sql`, `src/hr/auth.ts` | Peran portal dan peran HR berasal dari representasi yang saling terkait. Cakupan akses harus diperiksa di titik eksekusi. |
| `src/lib/forms-db.ts`, `src/forms/`, `src/app/admin/setting/form/actions.ts` | Definisi form hadir dalam source dan database. Data respons berversi dan kolom operasional SK memiliki fungsi berbeda. |
| `src/lib/sk-activation.ts`, `src/db/account-identity.ts` | Profil dipakai ulang lintas domain. Alur keluarga memerlukan pencocokan dan relasi keluarga, sedangkan penyambungan akun melibatkan kecocokan email dan keunikan identitas. |
| `src/db/index.ts`, `src/hr/db.ts`, `src/hr/leave-service.ts` | Dua driver PostgreSQL memakai DB yang sama serta pengelolaan transaksi berbeda. |
| `next.config.ts`, `Dockerfile`, `docker-compose.yml` | Output standalone, service migrator, volume DB/berkas terpisah, port terikat loopback pada Compose yang dikirim. |
| `src/lib/storage.ts`, `src/hr/proof-storage.ts`, `public/sw.js` | Pemulihan operasional melibatkan DB dan dua direktori berkas. Cache browser hanya menyimpan subset shell/aset. |

**INFERRED.** Bentuk deployment paling sesuai disebut aplikasi monolitik dengan batas domain di dalam satu proyek. **UNKNOWN.** Replika produksi, proxy, scheduler aktual dan sistem observabilitas di luar paket. **PROPOSED.** Uji layanan dengan data sintetis dan volume staging sebelum menilai kesetaraan saat runtime.

Rincian tersedia di [arsitektur sistem](../architecture/system.md), [peta integrasi](../architecture/integrations.md) dan [keputusan arsitektur clone](../architecture/adr-001-preserve-runtime.md).
