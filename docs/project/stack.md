# Stack dan dependensi

Dockerfile memilih Node 24 Alpine dan Compose memilih PostgreSQL 17 Alpine. App Router membangun aplikasi Next.js standalone. TypeScript menggunakan strict, moduleResolution bundler dan alias `@/* → ./src/*`. PostCSS memproses Tailwind.

Lockfile npm v3, 251 entri paket non-root (termasuk dependensi opsional/platform). Matriks ini membedakan deklarasi paket dari bukti pemakaiannya.

| Paket langsung | Kelompok | Rentang | Versi terkunci |
|---|---|---|---|
| `@fontsource/quicksand` | dependencies | `^5.2.8` | 5.2.8 |
| `better-auth` | dependencies | `^1.3.0` | 1.7.29 |
| `drizzle-orm` | dependencies | `^0.44.0` | 0.44.7 |
| `jszip` | dependencies | `3.10.2` | 3.10.2 |
| `next` | dependencies | `^15.5.0` | 15.5.29 |
| `nodemailer` | dependencies | `^6.10.0` | 6.10.1 |
| `pg` | dependencies | `^8.13.1` | 8.23.1 |
| `postgres` | dependencies | `^3.4.5` | 3.4.9 |
| `react` | dependencies | `^19.1.0` | 19.3.1 |
| `react-dom` | dependencies | `^19.1.0` | 19.3.1 |
| `sharp` | dependencies | `0.35.6` | 0.35.6 |
| `typeface-baloo` | dependencies | `^1.1.13` | 1.1.13 |
| `zod` | dependencies | `^3.25.0` | 3.25.76 |
| `@tailwindcss/postcss` | devDependencies | `^4.1.0` | 4.3.5 |
| `@types/node` | devDependencies | `^22` | 22.20.7 |
| `@types/nodemailer` | devDependencies | `^6.4.0` | 6.4.24 |
| `@types/pg` | devDependencies | `^8.11.10` | 8.23.1 |
| `@types/react` | devDependencies | `^19` | 19.3.3 |
| `@types/react-dom` | devDependencies | `^19.0.0` | 19.3.0 |
| `drizzle-kit` | devDependencies | `^0.31.0` | 0.31.11 |
| `playwright-core` | devDependencies | `1.65.2` | 1.65.2 |
| `tailwindcss` | devDependencies | `^4.1.0` | 4.3.5 |
| `tsx` | devDependencies | `^4.19.0` | 4.23.15 |
| `typescript` | devDependencies | `^5.8.0` | 5.9.3 |

Saat HRD menekan **Ekspor Excel**, peramban memuat JSZip untuk mengemas lembar rekap dalam format Office Open XML (.xlsx). [Kontrak rekap](../modules/cuti.md#rekap-bulanan-dan-ekspor-excel).

Sesi aktif dibuat oleh `src/lib/auth.ts`. Drizzle dan driver postgres digunakan untuk SK, sedangkan pool pg melayani HR. better-auth dan nodemailer terdaftar di manifest. Pencarian impor pada src tidak menemukan integrasi runtime langsung untuk keduanya. Template SMTP dan BETTER_AUTH_SECRET tetap dipertahankan sebagai konfigurasi asal.

Jalankan `npm ci --legacy-peer-deps` seperti tahap deps di Dockerfile. Versi transisi framework, React, adapter ORM dan major PostgreSQL harus dievaluasi bersama lockfile beserta regresi integrasinya.
