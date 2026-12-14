import { MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { Scanner } from "./scanner";

export const metadata = { title: "Scan QR · Yayasan Eunike" };

export default async function ScanPage() {
  const user = await requireMobileUser("/portal/scan-qr");
  return <MobileShell active="scan">
    <h1 className="mb-3 text-3xl">Scan QR</h1>
    {user.profileId ? <Scanner /> : <p className="card">Akun ini belum terhubung ke profil peserta. Hubungi pengurus untuk menghubungkannya.</p>}
  </MobileShell>;
}
