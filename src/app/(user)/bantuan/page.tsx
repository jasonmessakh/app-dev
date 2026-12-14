export default function Bantuan() {
  const faq = [
    ["Bagaimana cara memasang aplikasi?", "Android: buka menu ⋮ di Chrome lalu pilih \"Instal aplikasi\". iPhone: tekan tombol Bagikan di Safari lalu \"Tambah ke Layar Utama\"."],
    ["Isian saya hilang?", "Tidak. Isian form tersimpan otomatis di HP sampai berhasil dikirim."],
    ["Link form suami/istri/referensi", "Link dikirim tim BPE lewat WhatsApp dan hanya bisa dipakai sekali."],
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Bantuan</h1>
      {faq.map(([q, a]) => (
        <details key={q} className="card group">
          <summary className="cursor-pointer list-none font-bold">{q}</summary>
          <p className="mt-2 text-sm text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
