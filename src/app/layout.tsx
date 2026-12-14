import "./globals.css";
import type { Metadata, Viewport } from "next";
import { SwRegister } from "../components/sw-register";

export const metadata: Metadata = {
  title: "Yayasan Eunike",
  description: "Layanan Member, Staff, dan pendaftaran Sahabat Kristus.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Eunike", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
