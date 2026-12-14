export const ROLES: { code: string; nama: string; kelompok: "member" | "staff" | "admin"; modul: string | null }[] = [
  { code: "anggota", nama: "Anggota", kelompok: "member", modul: null },
  { code: "anak", nama: "Anak", kelompok: "member", modul: null },
  { code: "pewawancara", nama: "Pewawancara calon SK", kelompok: "member", modul: "sk" },
  { code: "pengurus_group", nama: "Pengurus Group", kelompok: "member", modul: "group" },
  { code: "karyawan", nama: "Karyawan", kelompok: "staff", modul: "hr" },
  { code: "atasan_1", nama: "Atasan level 1", kelompok: "staff", modul: "hr" },
  { code: "atasan_2", nama: "Atasan level 2", kelompok: "staff", modul: "hr" },
  { code: "hrd", nama: "Admin HRD", kelompok: "admin", modul: "hr" },
  { code: "finance", nama: "Finance", kelompok: "staff", modul: null },
  { code: "konselor", nama: "Konselor", kelompok: "staff", modul: "konseling" },
  { code: "konselor_admin", nama: "Admin Konseling", kelompok: "staff", modul: "konseling" },
  { code: "admin_bpe", nama: "Admin BPE", kelompok: "admin", modul: "sk" },
  { code: "superadmin", nama: "Super Admin aplikasi", kelompok: "admin", modul: null },
];

export const CABANG = [
  { kode: "gading", nama: "SK Kelapa Gading", lokasi: "Graha Gepembri, Kelapa Gading, Jakarta Utara" },
  { kode: "grand_wisata", nama: "SK Grand Wisata", lokasi: "GKI Grand Wisata, Tambun Selatan, Kab. Bekasi" },
  { kode: "athalia", nama: "SK Athalia", lokasi: "Sekolah Athalia, Melati Mas, Tangerang" },
];

export const DEPT = [
  { id: "EUNIKE", name: "Eunike", offDays: [0, 6] },
  { id: "EUREKA", name: "Eureka", offDays: [0, 6] },
  { id: "SK", name: "SK", offDays: [0, 1] },
  { id: "RSK", name: "RSK", offDays: [0, 1] },
];

export const TYPES = [
  { id: "ANNUAL", name: "Cuti Tahunan", category: "CUTI", active: true, deduction: "FREE", maxDays: "365" },
  { id: "SPECIAL", name: "Cuti Khusus", category: "CUTI", active: false, deduction: "NONE", maxDays: "30" },
  { id: "MATERNITY", name: "Cuti Hamil", category: "CUTI", active: false, deduction: "NONE", maxDays: "120" },
  { id: "SICK_LIGHT", name: "Sakit Ringan", category: "SAKIT", active: false, deduction: "NONE", maxDays: "7" },
  { id: "SICK_SEVERE", name: "Sakit Berat", category: "SAKIT", active: false, deduction: "NONE", maxDays: "30" },
  { id: "SICK_LONG", name: "Sakit Berkepanjangan", category: "SAKIT", active: false, deduction: "NONE", maxDays: "365" },
  { id: "PERMIT_PRIVATE", name: "Izin Pribadi", category: "IZIN", active: false, deduction: "NONE", maxDays: "7" },
  { id: "PERMIT_SPECIAL", name: "Izin Khusus", category: "IZIN", active: false, deduction: "NONE", maxDays: "7" },
];

