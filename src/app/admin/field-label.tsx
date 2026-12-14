import type { ReactNode } from "react";

export function FieldLabel({ children, label, className = "" }: { children: ReactNode; label: string; className?: string }) {
  return <label className={`grid min-w-0 gap-1 text-sm ${className}`}>
    <span className="font-medium text-gray-700">{label}</span>
    {children}
  </label>;
}
