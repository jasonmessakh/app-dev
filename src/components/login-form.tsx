import Link from "next/link";
import { btnCls, inputCls } from "@/app/admin/ui";
import { login } from "@/app/(staff)/login/actions";
import type { PortalEntrance } from "@/lib/portal-roles";

const messages: Record<string, string> = {
  limit: "Terlalu banyak percobaan. Coba lagi setelah 15 menit.",
  salah: "Email atau kata sandi salah.",
  akses: "Akun ini belum memiliki akses ke layanan tersebut.",
};
export default function LoginForm({ entrance, next = "", error }: { entrance?: PortalEntrance; next?: string; error?: string }) {
  const admin = entrance === "admin";
  const label = entrance ? { member: "Member", staff: "Staff", admin: "Admin" }[entrance] : "Eunike";
  return <div className="mx-auto w-full max-w-sm space-y-5 py-8">
    <h1 className="text-2xl font-bold">Masuk {label}</h1>
    {error && Object.hasOwn(messages, error) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{messages[error]}</p>}
    <form action={login} className={admin ? "space-y-4 rounded-xl border border-gray-200 bg-white p-5" : "card space-y-4"}>
      <input type="hidden" name="entrance" value={entrance ?? ""} />
      <input type="hidden" name="next" value={next} />
      <label className="block"><span className="mb-1 block text-sm font-semibold">Email</span>
        <input name="email" type="email" required autoComplete="username" className={admin ? inputCls : "input"} /></label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">Kata sandi</span>
        <input name="password" type="password" required autoComplete="current-password" className={admin ? inputCls : "input"} /></label>
      <button className={admin ? btnCls + " w-full" : "btn w-full"}>Masuk</button>
    </form>
    {!admin && <Link href="/" className="block text-center text-sm font-semibold underline">Pendaftaran SK tanpa login</Link>}
  </div>;
}
