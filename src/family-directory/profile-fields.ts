// Only columns reviewed for the Super Admin directory are projected by its query.
export const profileSections = [
  { title: "Identitas", fields: [
    ["foto_profile", "Foto profil"], ["full_name", "Nama lengkap"], ["first_name", "Nama depan"],
    ["last_name", "Nama belakang"], ["gender", "Jenis kelamin"], ["birthday", "Tanggal lahir"],
    ["relationship_status", "Status hubungan"], ["member_code", "Kode anggota"],
  ] },
  { title: "Kontak dan alamat", fields: [
    ["profile_hp", "Nomor HP"], ["profile_email", "Email profil"], ["alamat_rumah", "Alamat rumah"],
  ] },
  { title: "Gereja dan pelayanan", fields: [
    ["agama", "Agama"], ["gereja", "Gereja"], ["pelayanan", "Pelayanan"], ["alat_musik", "Alat musik"],
  ] },
  { title: "Janji Iman", fields: [
    ["va_account", "Virtual account"], ["lap_janji_iman", "Laporan Janji Iman"], ["is_janji_iman", "Janji Iman"],
  ] },
  { title: "Penanda pada profil", fields: [
    ["is_member", "Anggota"], ["is_konseling", "Konseling"], ["is_role_child", "Anak"],
    ["is_role_admin", "Admin"], ["is_role_super_admin", "Super Admin"], ["is_role_interviewer", "Pewawancara"],
    ["is_role_konselor", "Konselor"], ["is_role_konselor_admin", "Admin Konselor"],
    ["is_role_atasan1", "Atasan 1"], ["is_role_atasan2", "Atasan 2"], ["is_role_karyawan", "Karyawan"],
    ["is_role_hrd", "HRD"], ["is_role_finance", "Finance"], ["is_re_reg", "Daftar ulang"],
    ["is_maintenance", "Maintenance"],
  ] },
  { title: "Referensi sistem", fields: [
    ["id", "ID profil"], ["user_id", "ID user"], ["created_at", "Profil dibuat"], ["counter", "Counter"],
  ] },
] as const;

type ProfileKey = (typeof profileSections)[number]["fields"][number][0];
export type DirectoryProfile = Record<ProfileKey, string | number | boolean | null>;

const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export function directoryDate(raw: string | null) {
  if (!raw) return "Belum tercatat";
  const date = new Date(raw.slice(0, 10) + "T00:00:00Z");
  return Number.isNaN(date.valueOf()) ? raw : dateFormat.format(date);
}
