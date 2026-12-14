import type { FormDef } from "./types";

const SETUJU = ["Sangat setuju", "Setuju", "Tidak setuju", "Sangat tidak setuju", "Tidak tahu"];
const RELASI = ["Disukai banyak orang dan sangat memberkati orang lain", "Memiliki relasi yang cukup baik dengan orang lain",
  "Tidak punya banyak teman dekat, tapi tidak ada masalah dengan orang lain", "Memiliki kesulitan dalam membangun relasi dengan orang lain",
  "Cenderung mengakibatkan masalah relasi/konflik dengan orang lain"];
const KOMIT = ["Setia pada komitmen/janji", "Kadang tidak memenuhi janji", "Sering lupa/tidak memenuhi komitmen/janji", "Tidak bisa dipercaya"];

export const referensiForm: FormDef = {
  id: "referensi",
  title: "Rekomendasi untuk Penerimaan Murid Bina Iman Keluarga Sahabat Kristus",
  intro: "Terima kasih sudah menyediakan diri dan waktu untuk memberikan sedikit informasi dalam rangka penerimaan Bina Iman Keluarga Sahabat Kristus. Mohon kiranya Bapak/Ibu menjawab sesuai dengan pengenalan yang sebenarnya.",
  sections: [
    { title: "Profil Pemberi Rekomendasi", fields: [
      { name: "namaAnda", label: "Nama Anda", type: "text", required: true },
      { name: "hubungan", label: "Hubungan Anda dengan pendaftar", type: "radio", required: true, options: ["Rekan", "Keluarga", "Rohaniwan / Pembimbing Rohani", "Lainnya"] },
      { name: "pekerjaan", label: "Pekerjaan", type: "radio", required: true, options: ["Rohaniwan", "Ibu Rumah Tangga", "Pengusaha", "Karyawan", "Pelajar", "Lainnya"] },
      { name: "umur", label: "Umur", type: "number", required: true },
      { name: "pendidikan", label: "Pendidikan Anda", type: "radio", required: true, options: ["SD", "SMP", "SMA", "D1-D3", "S1", "S2", "S3"] },
    ]},
    { title: "Pengenalan", fields: [
      { name: "lamaMengenal", label: "Saya mengenal pendaftar selama", type: "radio", required: true, options: ["Kurang dari 3 tahun", "3-5 tahun", "5-10 tahun", "Lebih dari 10 tahun"] },
      { name: "mengenalDekat", label: "Saya mengenal dekat", type: "radio", required: true, options: ["Suami", "Istri", "Suami dan Istri", "Tidak keduanya"] },
      { name: "mengenalDi", label: "Saya mengenal pendaftar di", type: "text", required: true },
      { name: "konflikSerius", label: "Dalam relasi suami istri, pendaftar sedang dalam masalah konflik yang serius", type: "radio", required: true, options: SETUJU },
    ]},
    { title: "Relasi dengan Tuhan", fields: [
      { name: "kelahiranBaru", label: "Dalam relasi dengan Tuhan, suami istri sudah mengalami kelahiran baru dalam Kristus", type: "radio", required: true,
        options: ["Suami dan Istri", "Suami saja", "Istri saja", "Pasangan suami istri tidak menunjukan pengalaman kelahiran baru", "Tidak tahu"] },
      { name: "kehidupanRohani", label: "Dalam relasi dengan Tuhan, suami istri memiliki kehidupan rohani yang baik", type: "radio", required: true,
        options: ["Suami dan Istri", "Suami saja", "Istri saja", "Pasangan suami istri tidak menunjukan kehidupan yang baik", "Tidak tahu"] },
      { name: "suamiBelajarAlkitab", label: "Suami menunjukkan keinginannya belajar kebenaran Alkitab", type: "radio", required: true, options: SETUJU },
      { name: "istriBelajarAlkitab", label: "Istri menunjukkan keinginannya belajar kebenaran Alkitab", type: "radio", required: true, options: SETUJU },
      { name: "bergereja", label: "Dalam hal bergereja & pelayanan (jawaban bisa lebih dari satu)", type: "checkbox", options: [
        "Suami rutin beribadah tiap minggu", "Istri rutin beribadah tiap minggu", "Suami aktif terlibat dalam pelayanan di dalam gereja",
        "Istri aktif terlibat dalam pelayanan di gereja", "Suami rajin mengikuti pembinaan rohani", "Istri rajin mengikuti pembinaan rohani", "Tidak tahu"] },
    ]},
    { title: "Karakter Suami Istri", fields: [
      { name: "suamiBelajarPeran", label: "Suami menunjukkan kesukaannya belajar peran menjadi suami/ayah", type: "radio", required: true, options: SETUJU },
      { name: "istriBelajarPeran", label: "Istri menunjukkan kesukaannya belajar peran menjadi istri/ibu", type: "radio", required: true, options: SETUJU },
      { name: "suamiTanggungJawab", label: "Suami adalah orang yang bertanggung jawab", type: "radio", required: true, options: SETUJU },
      { name: "istriKarakterBaik", label: "Istri adalah orang yang memiliki karakter yang baik", type: "radio", required: true, options: SETUJU },
      { name: "mintaNasehat", label: "Mereka pernah berdiskusi atau minta nasehat/bimbingan rohani pada saya ketika menghadapi masalah kehidupan", type: "radio", required: true, options: ["Ya", "Tidak", "Tidak ingat"] },
      { name: "tidakPernahMasalah", label: "Keluarga mereka terlihat tidak pernah mengalami masalah", type: "radio", required: true, options: SETUJU },
    ]},
    { title: "Relasi & Komitmen", fields: [
      { name: "relasiSuami", label: "Dalam relasi dengan orang lain, suami", type: "radio", required: true, options: RELASI },
      { name: "relasiIstri", label: "Dalam relasi dengan orang lain, istri", type: "radio", required: true, options: RELASI },
      { name: "komitmenSuami", label: "Dalam hal komitmen secara umum, suami menunjukkan", type: "radio", required: true, options: KOMIT },
      { name: "komitmenIstri", label: "Dalam hal komitmen secara umum, istri menunjukkan", type: "radio", required: true, options: KOMIT },
    ]},
    { title: "Rekomendasi Anda", fields: [
      { name: "rekomendasi", label: "Rekomendasi Anda untuk pasangan mendaftar di komunitas Bina Iman Keluarga Sahabat Kristus", type: "radio", required: true,
        options: ["Sangat setuju", "Setuju", "Netral", "Tidak setuju", "Sangat tidak setuju"] },
      { name: "alasanRekomendasi", label: "Alasan jawaban Anda di atas", type: "textarea", required: true },
      { name: "catatanLain", label: "Catatan lain yang perlu kami perhatikan", type: "textarea" },
    ]},
  ],
};
