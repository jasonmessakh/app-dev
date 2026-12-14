import Link from "next/link";

import { canManageSk } from "@/lib/portal-roles";
import { requireAdminPortal, isAdmin } from "@/lib/auth";

const MODUL = [
  { t: "Pendaftaran SK", d: "Dashboard statistik, Visi Misi, pendaftaran, wawancara, absensi, dan daftar ulang.", h: "/admin", c: "bg-blue-600", i: "✚" },
  { t: "Absensi Anggota SK", d: "Laporan kehadiran per grup dan semester.", h: "/admin/absensi-anggota", c: "bg-purple-700", i: "✓" },
  { t: "Konseling", d: "Dalam pengembangan.", h: "/admin/maintenance?f=Konseling", c: "bg-emerald-600", i: "♥" },
  { t: "Manajemen Grup", d: "Kelola anggota, pengurus, dan tipe grup.", h: "/admin/group", c: "bg-amber-500", i: "◎" },
];

export default async function Page() {
  const user = await requireAdminPortal();
  const modules = canManageSk(user) ? [...MODUL] : [];
  if (isAdmin(user)) modules.push(
    { t: "Pertemuan", d: "Atur pertemuan dan QR untuk pencatatan kehadiran.", h: "/admin/pertemuan", c: "bg-indigo-700", i: "▦" },
    { t: "BOR", d: "Kelola kelas BOR, penugasan petugas, dan hasil pertemuan.", h: "/admin/bor", c: "bg-teal-700", i: "▤" },
  );
  modules.push({ t: "Kalender", d: "Jadwal lintas layanan sesuai kewenangan Anda.", h: "/admin/kalender", c: "bg-indigo-600", i: "▦" });
  if (user.roleCodes.includes("hrd")) modules.push({
    t: "Ruang Admin HRD", d: "Analisis cuti dan tindak lanjut permohonan seluruh departemen.",
    h: "/admin/hrd", c: "bg-purple-700", i: "▤",
  });
  if (user.roleCodes.includes("superadmin")) modules.push({
    t: "Pengaturan cuti", d: "Kebijakan cuti, kalender kerja, dan audit.",
    h: "/hr/admin/policy", c: "bg-purple-700", i: "▦",
  });
  if (isAdmin(user)) modules.push({
    t: "Akun & Peran", d: "Identitas login, akses aplikasi, dan data pegawai.", h: "/admin/akun", c: "bg-slate-700", i: "⚙",
  });
  if (isAdmin(user)) modules.push({
    t: "Direktori Keluarga", d: "Lihat anggota keluarga dan keanggotaan grup mereka.", h: "/admin/keluarga", c: "bg-teal-700", i: "⌂",
  });
  if (isAdmin(user)) modules.push({
    t: "Pengaturan", d: "Alasan tidak hadir anggota dan template WhatsApp Pendaftaran SK.", h: "/admin/pengaturan", c: "bg-purple-700", i: "⚙",
  });
  return (
    <>
      <h1 className="mb-2 text-2xl font-semibold text-gray-800">Pilih modul</h1>
      <p className="mb-6 text-sm text-gray-500">Setiap modul punya menu dan dashboard sendiri.</p>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {modules.map((m) => (
          <Link key={m.t} href={m.h} className="rounded-2xl border border-gray-200 bg-white p-6 no-underline hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            <span aria-hidden="true" className={`inline-flex h-12 w-12 items-center justify-center rounded-xl text-xl text-white ${m.c}`}>{m.i}</span>
            <h2 className="mt-4 text-lg font-semibold text-gray-800">{m.t}</h2>
            <p className="mt-1 text-sm text-gray-500">{m.d}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
