import type { Metadata } from "next";
export const metadata: Metadata = { title: { default: "Cuti, Izin & Sakit · Eunike", template: "%s · Cuti Eunike" } };
export default function HrLayout({ children }: { children: React.ReactNode }) {
  return children;
}
