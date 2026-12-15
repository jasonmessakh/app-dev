# Alur publik keluarga

Ikuti AGENTS.md di akar proyek.

1. Periksa parameter Visi Misi/pendaftaran dan kunci draf per formulir sebelum mengubah navigasi. Uji keputusan lanjut dan tunda, kembali dari bantuan dan pengiriman pada dua tab dengan fixture sintetis.

2. Untuk tautan /isi/[token] dan /daftar-ulang/[token], validasi data target di aksi server. Uji tautan tidak ditemukan, sudah dipakai dan permintaan berulang. Rahasiakan token aktual. Periksa jalur loadForm, parseForm dan penyimpanan respons menurut versi.

3. Pertahankan BrandShell, pesan kesalahan per kolom dan tampilan ponsel. Jika mengubah komponen atau definisi formulir bersama, periksa pula src/forms/AGENTS.md.

## Formulir publik dan Member

Gunakan komponen pendaftaran, isian individu dan daftar ulang bersama rute portal. Sesi Member tetap melalui `/portal/pendaftaran-anak`. Periksa ID pengaju dan relasi keluarga pada aksi server serta saat merender. Jangan membuka pengajuan Member melalui token publik atau menyimpan draf Member di perangkat bersama. Uji pengguna lain, status kedaluwarsa, pengiriman serentak serta tautan undangan yang benar. [Aturan Tahap 0](../../../docs/qa/tahap-0.md).
