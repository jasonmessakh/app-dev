import Link from "next/link";

export default function Home() {
  return <div className="space-y-5">
    <section className="rounded-3xl bg-brand p-6 text-white">
      <p className="text-sm text-lavender">Bina Iman Keluarga</p>
      <h1 className="mt-2 text-3xl font-bold">Pendaftaran Sahabat Kristus</h1>
      <p className="mt-3">Mulai dengan mendaftarkan keluarga untuk mengikuti pertemuan Visi Misi.</p>
      <Link href="/visi-misi" className="btn mt-5">Daftar Visi Misi</Link>
    </section>
    <section className="card space-y-3">
      <h2 className="font-bold">Sudah dihubungi tim BPE?</h2>
      <p className="text-sm text-muted">Buka tautan dari tim BPE agar data keluarga yang pernah diisi muncul di formulir lanjutan.</p>
      <Link href="/bantuan" className="font-semibold underline">Bantuan pendaftaran</Link>
    </section>
    <nav aria-label="Masuk ke akun Eunike" className="flex justify-center gap-5 text-sm font-semibold">
      <Link href="/masuk/member">Masuk Member</Link>
      <Link href="/masuk/staff">Masuk Staff</Link>
      <Link href="/masuk/admin">Masuk Admin</Link>
    </nav>
  </div>;
}
