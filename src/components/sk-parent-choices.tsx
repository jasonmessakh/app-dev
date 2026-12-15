import Link from "next/link";
import { registrationHome, type Parents } from "@/lib/sk-household";

export function ParentChoices({ path, mode }: {path: string; mode: Parents}) {
  return <div className="card space-y-3 text-sm">
    <p>Sudah menjadi anggota? <Link className="font-semibold underline" href={registrationHome}>Masuk untuk mendaftarkan anak lain</Link>.</p>
    <nav aria-label="Data orang tua" className="flex flex-wrap gap-2">
      {([["keduanya", "Ayah dan ibu"], ["ayah", "Ayah saja"], ["ibu", "Ibu saja"]] as const).map(([key, name]) =>
        <Link key={key} className={mode === key ? "btn" : "btn-outline"} aria-current={mode === key ? "page" : undefined}
          href={path + "?orang=" + key}>{name}</Link>)}
    </nav>
  </div>;
}
