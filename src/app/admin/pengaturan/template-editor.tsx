"use client";

import { useRef, useState } from "react";
import { renderTemplate, templateFields, validateTemplate, waActions, type WaAction } from "@/lib/wa-template";
import { saveWaTemplate } from "./actions";
import { btnCls, btnGhost, inputCls } from "../ui";

const contoh = { nama: "Ibu Maya", pasangan: "Ardi & Sari", tautan: "https://contoh.invalid/formulir" };

export function TemplateEditor({ actionKey, original }: { actionKey: WaAction; original: string }) {
  const [body, setBody] = useState(original);
  const field = useRef<HTMLTextAreaElement>(null);
  const error = validateTemplate(actionKey, body);
  function insert(name: string) {
    const input = field.current;
    if (!input) return;
    const token = "{{" + name + "}}";
    const start = input.selectionStart;
    const next = body.slice(0, start) + token + body.slice(input.selectionEnd);
    setBody(next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + token.length, start + token.length);
    });
  }
  return (
    <details className="rounded-xl border border-gray-200">
      <summary className="admin-disclosure m-2">{waActions[actionKey].label}</summary>
      <form action={saveWaTemplate} className="space-y-3 p-4 pt-0">
        <input type="hidden" name="action" value={actionKey} />
        <input type="hidden" name="original" value={original} />
        <label className="block text-sm">Teks WhatsApp
          <textarea ref={field} name="body" value={body} rows={5} required maxLength={2400}
            className={inputCls} onChange={(e) => setBody(e.target.value)} />
        </label>
        <div className="flex flex-wrap items-center gap-2 text-sm"><span>Sisipkan</span>
          {templateFields(actionKey).map((name) => <button key={name} type="button"
            className={btnGhost} onClick={() => insert(name)}>{name}</button>)}
        </div>
        <div className="rounded-lg bg-gray-50 p-3 text-sm">
          <strong>Pratinjau dengan data contoh</strong>
          <p className="mt-1 whitespace-pre-wrap break-words">{renderTemplate(body, contoh)}</p>
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button disabled={Boolean(error)} className={btnCls + " disabled:opacity-50"}>Simpan pesan</button>
      </form>
    </details>
  );
}
