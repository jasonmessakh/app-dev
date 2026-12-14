import { inputCls } from "@/app/admin/ui";
import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";
export const fieldClass = inputCls + " min-h-11";
export function Field({
  label,
  className = fieldClass,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block space-y-2 text-sm font-semibold">
      <span>{label}</span>
      <input {...props} className={className} />
    </label>
  );
}
export function Select({
  label,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className="block space-y-2 text-sm font-semibold">
      <span>{label}</span>
      <select {...props} className={fieldClass}>
        {children}
      </select>
    </label>
  );
}
export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl bg-blue-50 p-4 text-sm leading-relaxed text-blue-700">
      {children}
    </p>
  );
}
export function Check({
  name,
  label,
  checked,
  onChange,
  value,
}: {
  name: string;
  label: string;
  checked?: boolean;
  onChange?: InputHTMLAttributes<HTMLInputElement>["onChange"];
  value?: string;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={checked}
        onChange={onChange}
        className="size-5 rounded border-gray-300 text-blue-600"
      />
      {label}
    </label>
  );
}
