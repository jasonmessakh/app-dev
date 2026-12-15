# Form Builder dan pilihan referensi SK

**IMPLEMENTED_UNVERIFIED** · CONFIRMED untuk keberadaan dan perilaku yang terlihat dalam kode. Pengujian di bawah adalah skenario penerimaan kecuali hasil eksekusi dinyatakan pada laporan verifikasi klon.

Superadmin mengatur daftar pilihan dan menerbitkan versi pertanyaan yang akan dibaca formulir keluarga.

| Area | Implementasi dalam snapshot |
|---|---|
| Antarmuka | /admin/setting untuk pilihan, /admin/setting/form dan /admin/setting/form/[code] untuk versi. FormRenderer menyajikan definisi aktif pada formulir publik. |
| Izin dan kontrak | Halaman pilihan, daftar formulir, dan detail versinya memeriksa kewenangan Admin BPE atau Super Admin sebelum memuat data. Aksi mengubah pilihan, membuat atau menghapus draf, mengubah pertanyaan dan menerbitkan versi memerlukan Super Admin. |
| Data | setting, form, form_version, form_section, form_question, form_response dan form_answer. Empat kode sumber awal ialah visi-misi, pendaftaran, individu dan referensi. |

## Alur dan aturan bisnis

1. Buat draf dengan menyalin bagian dan pertanyaan versi aktif. Antarmuka mengedit draf. Pertanyaan terkunci membatasi jenis properti yang dapat diubah melalui ubahPertanyaan.
2. Terbitkan versi dalam transaksi yang menandai versi terbit dan memindahkan activeVersionId. loadForm mengambil bagian dan pertanyaan aktif dalam urutan sorting; daftar pilihan dapat berasal dari setting.
3. Jika belum ada versi aktif untuk kode bawaan, definisi kode tetap digunakan. saveResponse melewati penulisan jawaban generik jika versionId kosong. Data operasional masih diproses oleh aksi masing-masing.

## Skenario penerimaan

- Uji satu pengiriman sebelum seed, sesudah seed dan sesudah penerbitan versi baru. Periksa dampaknya pada form_response.version_id dan data operasional.
- Periksa akses dengan tiga akun terpisah. Admin HRD tanpa penugasan SK ditolak saat membuka URL pengaturan secara langsung. Admin BPE dapat melihat daftar dan detail formulir. Hanya Super Admin dapat menerbitkan draf.
- Cocokkan tampilan pertanyaan terkunci serta perubahan label dengan riwayat jawaban yang sudah ada.

## Batas dan keputusan terbuka

- Jalur tambahPertanyaan memeriksa keberadaan section, tetapi tidak memeriksa status terbit versinya di server. Imutabilitas versi terbit perlu penguatan pada perubahan terpisah.
- saveResponse membatasi jenis subjek pada empat konteks SK. Penggunaan untuk domain lain memerlukan desain dan uji sendiri.

## Sumber implementasi

- `src/app/admin/setting/form/actions.ts`
- `src/app/admin/setting/actions.ts`
- `src/lib/forms-db.ts`
- `src/lib/settings.ts`
- `src/db/schema-forms.ts`
- `src/db/seed-forms.ts`

## Bukti pada clone

**IMPLEMENTED_VERIFIED untuk skenario berikut.** Empat formulir bawaan berhasil diterbitkan oleh seed. Formulir publik beserta respons berversi digunakan pada alur browser. Siklus pengeditan dan publikasi custom melalui admin memerlukan UAT terpisah. [Bukti eksekusi](../qa/public-workflow.md).

## Pengurutan pada halaman Admin

Admin dapat mengurutkan tampilan daftar formulir melalui kepala tabel, serta versi, pertanyaan per bagian dan pilihan dropdown melalui **Urutkan**. Nilai **Urutan** pada editor tetap menentukan susunan formulir yang diterbitkan dan berubah hanya saat disimpan.

## Tampilan Admin, Desember 2026

Dari daftar Form Builder, pilih **Kelola** pada formulir yang dituju. Nama aksesibel kontrol membedakan formulir antarbaris. Periksa label yang tetap terlihat saat mengubah isian di pengaturan pilihan dan editor. Uji penelusuran versi dan pertanyaan dengan keyboard sebelum memeriksa tindakan publikasi.

## Formulir keluarga pada Tahap 0

`familyForm` menerapkan pilihan orang tua yang dicantumkan di atas definisi versi terbit maupun cadangan. Portal mengisi identitas dari sesi dan periode dari pengajuan. Pertahankan key `anak1Daftar` hingga `anak4Daftar` dengan nilai Ya atau Tidak. Saat lanjut, setiap anak bernama perlu pilihan eksplisit dan sedikitnya satu anak harus bertanda Ya. Jangan membuat validasi batas usia. Jawaban `periode` berversi juga dipakai saat membaca riwayat. [Alur dan bukti pengujian](../qa/tahap-0.md).
