"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { Result } from "@/hr/actions/common";
import { decisionAction } from "@/hr/actions/leave";
import { Button } from "./button";
import { fieldClass, Select } from "./fields";

export default function RequestDecisions({ id, version, actions }: {
  id: string;
  version: number;
  actions: [string, string][];
}) {
  const router = useRouter();
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const withdraw = actions[0]?.[0] === "WITHDRAW";

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const data = new FormData(event.currentTarget);
    submitting.current = true;
    setBusy(true);
    try {
      const response = await decisionAction(data);
      setResult(response);
      // A concurrent decision can change eligibility even when this action fails.
      router.refresh();
    } catch {
      setResult({ ok: false, message: "Hasil belum dapat dipastikan. Muat ulang untuk memeriksa status permohonan." });
      router.refresh();
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (!actions.length && !result) return null;
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5">
      {result && <p role="status" className={`rounded-xl p-3 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{result.message}</p>}
      {actions.length > 0 && (
        <form key={version} onSubmit={send} className={result ? "mt-4" : undefined}>
          <fieldset disabled={busy} className="space-y-4">
            <legend className="mb-3 text-lg font-bold">Tindakan</legend>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="version" value={version} />
            {withdraw ? (
              <input type="hidden" name="action" value="WITHDRAW" />
            ) : (
              <>
                <Select label="Keputusan" name="action">
                  {actions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
                <label className="block space-y-2 text-sm font-semibold">
                  <span>Catatan dan alasan</span>
                  <textarea name="note" rows={3} className={fieldClass} maxLength={2000} />
                </label>
              </>
            )}
            <Button type="submit" disabled={busy}>
              {busy ? "Memproses…" : withdraw ? "Batalkan permohonan" : "Simpan keputusan"}
            </Button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
