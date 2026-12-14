"use client";

import { useActionState, type ReactNode } from "react";
import { btnCls, btnGhost } from "../ui";
import { submitChange } from "./actions";

export function ChangeForm({ action, fields, button, primary = false, confirm, children }: {
  action: string; fields?: Record<string, string>; button: string; primary?: boolean; confirm?: string; children?: ReactNode;
}) {
  const [result, submit, pending] = useActionState(submitChange, { ok: false, message: "" });
  return <form action={submit} className="grid gap-2 text-sm" onSubmit={event => {
    if (!confirm) return;
    const destination = event.currentTarget.elements.namedItem("destinationId") as HTMLSelectElement | null;
    const to = destination?.selectedOptions[0]?.text;
    if (!window.confirm(confirm + (to ? " Tujuan: " + to + "." : ""))) event.preventDefault();
  }}>
    <input type="hidden" name="action" value={action} />
    {Object.entries(fields ?? {}).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
    {children}
    <button disabled={pending} className={(primary ? btnCls : btnGhost) + " justify-self-start disabled:opacity-60"}>{pending ? "Menyimpan…" : button}</button>
    {result.message && <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-green-800" : "text-red-800"}>{result.message}</p>}
  </form>;
}
