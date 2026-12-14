import { btnCls, btnGhost } from "@/app/admin/ui";
import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: "lg";
  variant?: "default" | "outline" | "brand";
};

export function Button({ size = "lg", variant = "default", className = "", ...props }: Props) {
  const color = { default: btnCls, outline: btnGhost, brand: "btn" }[variant];
  return <button {...props} data-size={size} className={`min-h-11 disabled:opacity-50 ${color} ${className}`} />;
}
