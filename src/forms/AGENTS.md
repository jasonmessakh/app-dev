# Formulir berversi

Ikuti AGENTS.md di akar proyek.

1. Telusuri tipe Field/FormDef, definisi bawaan, registration-steps.ts, src/lib/forms-db.ts, src/lib/form-parse.ts dan src/components/form-renderer.tsx. Perubahan field harus mempertimbangkan required, showIf, optionsFrom serta field yang dipakai aksi secara langsung.

2. loadForm menggunakan versi aktif jika tersedia. Jika versi aktif belum ada untuk kode bawaan, definisi cadangan menghasilkan versionId null; saveResponse melewati penulisan jawaban berversi pada kondisi itu. Uji kedua kondisi bersama data domain yang disimpan.

3. Periksa pemetaan pertanyaan/section, field terkunci dan respons lama ketika mengubah publikasi. Gunakan respons sintetis dan jaga arti key yang dipakai versi terdahulu.
