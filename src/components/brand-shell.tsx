import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource/quicksand/latin-400.css";
import "@fontsource/quicksand/latin-500.css";
import "@fontsource/quicksand/latin-600.css";
import "@fontsource/quicksand/latin-700.css";
import "typeface-baloo";

export function BrandShell({ children, home = "/", actions, footer, variant = "public" }: {
  children: ReactNode;
  home?: string;
  variant?: "public" | "mobile";
  actions?: ReactNode;
  footer?: ReactNode;
}) {
  return <div className={`app brand-shell ${variant === "mobile" ? "mobile-shell" : ""}`}>
    <header className="safe-top sticky top-0 z-20 border-b border-line bg-white">
      <div className="flex min-h-16 items-center justify-between gap-3 px-5">
        <Link href={home} aria-label="Beranda Eunike">
          <img src="/brand/logo-horizontal.png" alt="Yayasan Eunike" width={145} height={40} className="h-10 w-auto" />
        </Link>
        {actions}
      </div>
    </header>
    <main className="relative isolate flex-1 px-4 pb-8 pt-5">
      <div aria-hidden="true" className="blob -right-16 -top-10 -z-10 h-48 w-48 bg-pink" />
      <div aria-hidden="true" className="blob -left-20 top-80 -z-10 h-40 w-40 bg-lavender" />
      {children}
    </main>
    {footer}
  </div>;
}
