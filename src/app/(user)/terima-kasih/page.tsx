import Link from "next/link";

const PESAN: Record<string, [string, string]> = {
  "visi-misi": ["Pendaftaran Visi Misi berhasil", "Terima kasih. Tim BPE akan menghubungi Bapak/Ibu melalui WhatsApp."],
  pendaftaran: ["Pendaftaran berhasil", "Kami akan segera menghubungi Anda."],
  selesai: ["Terima kasih", "Keputusan Bapak/Ibu sudah kami terima."],
  isian: ["Terima kasih sudah mengisi form ini", "Jawaban Anda sudah tersimpan."],
};

export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f = "isian" } = await searchParams;
  const [judul, isi] = PESAN[f] ?? PESAN.isian;
  return (
    <div className="card text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">✓</div>
      <h1 className="text-2xl font-bold">{judul}</h1>
      <p className="mt-2 text-muted">{isi}</p>
      <Link href="/" className="btn-outline mt-6 inline-block">Kembali ke beranda</Link>
    </div>
  );
}
