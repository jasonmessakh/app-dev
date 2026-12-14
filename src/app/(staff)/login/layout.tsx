import { BrandShell } from "@/components/brand-shell";

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <BrandShell>{children}</BrandShell>;
}
