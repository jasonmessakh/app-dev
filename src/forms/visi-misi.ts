import type { FormDef } from "./types";

export const visiMisiForm: FormDef = {
  id: "visi-misi",
  title: "Visi Misi BIK Sahabat Kristus",
  intro: "Khusus dibuka bagi keluarga yang memiliki anak yang belum berusia 5 tahun (SK Kelapa Gading, SK Grand Wisata, SK Athalia).",
  sections: [
    { title: "Data Keluarga", fields: [
      { name: "alamatLengkap", label: "Alamat lengkap dengan kode pos", type: "textarea", required: true },
      { name: "namaAyah", label: "Nama Lengkap Ayah", type: "text", required: true },
      { name: "waAyah", label: "No. WA Ayah", type: "tel", required: true, help: "Contoh: 6281211271xxx" },
      { name: "emailAyah", label: "Alamat Email Ayah", type: "email", required: true },
      { name: "tglLahirAyah", label: "Tanggal lahir Ayah", type: "date", required: true },
      { name: "namaIbu", label: "Nama Lengkap Ibu", type: "text", required: true },
      { name: "waIbu", label: "No. WA Ibu", type: "tel", required: true },
      { name: "emailIbu", label: "Alamat Email Ibu", type: "email", required: true },
      { name: "tglLahirIbu", label: "Tanggal lahir Ibu", type: "date", required: true },
      { name: "tglAnniversary", label: "Tanggal anniversary", type: "date", required: true },
    ]},
    { title: "Pilihan SK & Data Anak", fields: [
      { name: "pilihSKID", label: "Ingin bergabung di SK", type: "radio", required: true, optionsFrom: "pilihan_sk" },
      { name: "namaAnak", label: "Nama anak yang didaftarkan (memenuhi kriteria di atas)", type: "text", required: true },
      { name: "tglLahirAnak", label: "Tanggal lahir anak", type: "date", required: true },
      { name: "kelasAnak", label: "Kelas anak saat ini di sekolah", type: "text" },
      { name: "sekolahAnak", label: "Sekolah anak", type: "text" },
      { name: "namaKakak1", label: "Nama Kakak 1 (bila memiliki kakak)", type: "text" },
      { name: "tglLahirKakak1", label: "Tanggal lahir Kakak 1", type: "date" },
      { name: "kelasKakak1", label: "Kelas Kakak 1 di sekolah", type: "text" },
      { name: "sekolahKakak1", label: "Sekolah Kakak 1", type: "text" },
      { name: "namaKakak2", label: "Nama Kakak 2", type: "text" },
      { name: "tglLahirKakak2", label: "Tanggal lahir Kakak 2", type: "date" },
      { name: "kelasKakak2", label: "Kelas Kakak 2 di sekolah", type: "text" },
      { name: "sekolahKakak2", label: "Sekolah Kakak 2", type: "text" },
    ]},
    { title: "Visi Misi", fields: [
      { name: "jadwalVisiMisiID", label: "Ikut Visi Misi (sangat diharapkan bisa mengikuti secara onsite)", type: "radio", required: true, optionsFrom: "visi_misi_jadwal" },
      { name: "riwayatVisiMisiBPE", label: "Kami sudah pernah mengikuti acara visi misi SK pada tanggal ... dan hasil keputusan BPE SK adalah diterima/belum diterima untuk anak ke ...", type: "textarea", help: "Kosongkan jika belum pernah." },
      { name: "alasan", label: "Alasan mengikuti visi misi BIK SK saat ini adalah", type: "textarea", required: true },
      { name: "pertanyaan", label: "Pertanyaan", type: "textarea" },
      { name: "anggotaJemaat", label: "Anggota jemaat", type: "text" },
      { name: "beribadahDi", label: "Beribadah secara rutin di", type: "text" },
    ]},
  ],
};
