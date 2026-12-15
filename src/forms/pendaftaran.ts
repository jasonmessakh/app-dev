import type { Field, FormDef } from "./types";

const anak = (n: number): Field[] => [
  { name: `anak${n}Nama`, label: n === 1 ? "Nama Lengkap Anak 1" : `Nama Lengkap Anak ${n} (jika ada)`, type: "text", required: n === 1 },
  { name: `anak${n}Lahir`, label: `Tanggal Lahir Anak ${n}`, type: "date", required: n === 1 },
  { name: `anak${n}Gender`, label: `Jenis Kelamin Anak ${n}`, type: "radio", options: ["Laki-laki", "Perempuan"], required: n === 1 },
  { name: `anak${n}Daftar`, label: "Didaftarkan untuk ikut Sahabat Kristus?", type: "radio", options: ["Ya", "Tidak"], required: n === 1 },
];

const HUB = ["Rekan Kerja", "Rekan Pelayanan", "Keluarga", "Lain-lain"];
const ref = (n: number, desc: string): Field[] => [
  { name: `ref${n}Nama`, label: `Nama Referensi ${n}`, type: "text", required: n <= 2, help: desc },
  { name: `ref${n}Hp`, label: `HP Referensi ${n}`, type: "tel", required: n <= 2, help: "Format 62812xxxx" },
  { name: `ref${n}Email`, label: `Email Referensi ${n}`, type: "email" },
  { name: `ref${n}Hubungan`, label: "Hubungan dengan Anda", type: "radio", options: HUB, required: n <= 2 },
];

export const pendaftaranForm: FormDef = {
  id: "pendaftaran",
  title: "Registration SK",
  intro: "Kami bersyukur untuk keputusan Bapak/Ibu untuk melakukan pendaftaran Murid Bina Iman Keluarga Sahabat Kristus. Bapak, Ibu, silakan mengisinya bersama-sama. Terima kasih.",
  sections: [
    { title: "Profil Singkat", fields: [
      { name: "periode", label: "Periode Pendaftaran SK", type: "select", optionsFrom: "periode_sk", required: true },
      { name: "fullNameHusband", label: "Nama Lengkap Suami", type: "text", required: true },
      { name: "hpHusband", label: "HP Suami", type: "tel", required: true, help: "Kode negara Indonesia: 628211271xxx" },
      { name: "fullNameWife", label: "Nama Lengkap Istri", type: "text", required: true },
      { name: "hpWife", label: "HP Istri", type: "tel", required: true },
      { name: "pilihSK", label: "Pilihan SK", type: "radio", optionsFrom: "pilihan_sk", required: true },
      { name: "isMember", label: "Apakah Member SK?", type: "radio", required: true,
        options: ["Iya, saya mendaftar untuk anak yang lain", "Tidak, saya baru mendaftar"] },
      { name: "keputusan", label: "Mengenai pendaftaran SK, kami memilih untuk", type: "radio", required: true,
        options: ["lanjutkan proses pendaftaran", "menunda pendaftaran", "tidak lanjut pendaftaran"] },
    ]},
    { title: "Visi Misi & Pembayaran", fields: [
      { name: "visiMisi", label: "Saya mendaftar setelah mengikuti visi misi yang diadakan pada tanggal", type: "select", optionsFrom: "visi_misi_jadwal", required: true },
      { name: "payment", label: "Apakah Anda sudah melakukan pembayaran untuk pendaftaran?", type: "radio", required: true,
        options: ["Ya dan saya bisa lampirkan bukti transfer melalui form ini", "Belum"] },
      { name: "paymentProof", label: "Upload Bukti Pembayaran", type: "file",
        showIf: { name: "payment", equals: "Ya dan saya bisa lampirkan bukti transfer melalui form ini" } },
    ]},
    { title: "Data Anak", description: "Isi hingga empat anak. Pilih Ya untuk setiap anak yang didaftarkan dan Tidak untuk saudara yang hanya dicatat.", fields: [1, 2, 3, 4].flatMap(anak) },
    { title: "Informasi Lainnya", fields: [
      { name: "marriageDate", label: "Tanggal Pernikahan", type: "date", required: true },
      { name: "address", label: "Alamat Lengkap Rumah (lengkap dengan kota dan kode pos)", type: "textarea", required: true },
      { name: "address2", label: "Alamat Lengkap Rumah Kedua (jika ada)", type: "textarea" },
      { name: "husbandAddressWorkDailyActivities", label: "Alamat Kerja / Aktivitas Sehari-hari Suami", type: "textarea", required: true },
      { name: "wifeAddressWorkDailyActivities", label: "Alamat Kerja / Aktivitas Sehari-hari Istri", type: "textarea", required: true },
      { name: "fillFormIs", label: "Yang mengisi form ini adalah", type: "radio", options: ["Suami dan Istri", "Suami", "Istri"], required: true },
      { name: "knowSKfrom", label: "Mengenal Sahabat Kristus dari", type: "radio", required: true, options: [
        "Saudara yang juga anggota Sahabat Kristus", "Teman yang juga anggota Sahabat Kristus",
        "Kenalan yang bukan anggota Sahabat Kristus", "Website Eunike", "Medsos", "Lainnya"] },
    ]},
    { title: "Data Referensi (minimal 2)",
      description: "Orang-orang yang cukup mengenal Bapak/Ibu, misalnya hamba Tuhan, saudara, rekan sepelayanan, rekan kerja, pemimpin KTB/Komsel, teman di SK, dll.",
      fields: [
        ...ref(1, "Orang yang cukup mengenal Bapak/Ibu"),
        ...ref(2, "Rohaniwan/pembimbing rohani yang mengenal Anda dengan baik"),
        ...ref(3, "Anggota BIK Sahabat Kristus yang mengenal Anda dengan baik"),
      ] },
    { title: "Pertanyaan Lainnya", fields: [
      { name: "hopes", label: "Harapan mendaftarkan anak di BIK Sahabat Kristus adalah", type: "textarea", required: true },
      { name: "difficultiesChallenges", label: "Kesulitan/tantangan yang mungkin ada jikalau Anda menjadi anggota BIK Sahabat Kristus adalah", type: "textarea", required: true },
      { name: "notes", label: "Catatan/Pertanyaan (jika ada)", type: "textarea" },
    ]},
  ],
};
