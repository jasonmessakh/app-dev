"use client";

import { useActionState } from "react";
import { btnDanger, inputCls } from "../ui";
import { cancelMeetingAction } from "./actions";
import type { Target } from "@/member-attendance/meeting-admin";

export function CancelForm({ target, stamp }: { target: Target; stamp: string }) {
  const [state, submit, pending] = useActionState(cancelMeetingAction, { ok: false, message: "" });
  return <form action={submit} className="mt-4 grid max-w-xl gap-3 text-sm">
    <input type="hidden" name="jenis" value={target.source} />
    <input type="hidden" name="id" value={target.id} />
    <input type="hidden" name="stamp" value={stamp} />
    <label className="grid gap-1 font-semibold">Alasan pembatalan
      <textarea className={inputCls} required maxLength={500} rows={2} name="reason" />
    </label>
    <label className="flex items-start gap-2"><input type="checkbox" name="confirm" className="mt-1" required />
      Saya mengonfirmasi pembatalan pertemuan ini dan seluruh sesi grup yang tercantum dalam pratinjau.
    </label>
    <button className={btnDanger + " justify-self-start"} disabled={pending || state.ok}>
      {pending ? "Membatalkan…" : "Batalkan pertemuan"}
    </button>
    {state.message && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
