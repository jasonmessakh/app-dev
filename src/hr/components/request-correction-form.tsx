"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { correctionOptions } from "@/hr/request-correction";
import { correctRequestAction } from "@/hr/actions/leave";
import type { Result } from "@/hr/actions/common";
import { Button } from "./button";
import { durationLabels } from "./duration-format";
import { fieldClass, Select } from "./fields";

type Options = NonNullable<Awaited<ReturnType<typeof correctionOptions>>>;
type PaidSegment = "AM" | "PM" | "FULL";
const number = new Intl.NumberFormat("id-ID");

export default function RequestCorrectionForm({ id, version, currentType, currentSegment, date, options }: {
  id: string;
  version: number;
  currentType: string;
  currentSegment: string;
  date: string;
  options: Options;
}) {
  const router = useRouter();
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [typeId, setType] = useState(options.types.length === 1 ? options.types[0].id : "");
  const [segment, setSegment] = useState<PaidSegment | "">("");
  const [result, setResult] = useState<Result | null>(null);
  const type = options.types.find(t => t.id === typeId);
  const selectionAllowed = type && segment && (segment === "FULL" ? type.full_day : type.half_day);
  const target = segment === "FULL" ? 1 : 0.5;
  const difference = target - options.currentDeduction;
  const after = segment === "FULL" ? options.availableAfter.full : options.availableAfter.half;
  const unchanged = typeId === currentType && segment === currentSegment;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || !selectionAllowed || unchanged) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    sending.current = true;
    setBusy(true);
    try {
      const response = await correctRequestAction(data);
      setResult(response);
      if (response.ok) {
        form.reset();
        setSegment("");
      }
      router.refresh();
    } catch {
      setResult({ ok: false, message: "Muat ulang untuk memeriksa riwayat koreksi sebelum mencoba kembali." });
      router.refresh();
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return <details className="rounded-2xl border border-gray-200 bg-white p-5">
    <summary className="admin-disclosure cursor-pointer font-bold text-blue-700">Koreksi permohonan</summary>
    {result && <p role="status" className={`mt-4 rounded-lg p-3 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{result.message}</p>}
    {options.types.length === 0 ? <p className="mt-4 text-sm">Tidak ada jenis cuti berpotongan yang memenuhi aturan durasi, tanggal, dan bukti pada permohonan ini.</p>
      : <form onSubmit={save} className="mt-4" onChange={() => setResult(null)}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="version" value={version} />
          <input type="hidden" name="expectedAvailableAfter" value={after} />
          <Select label="Jenis cuti pengganti" name="typeId" required value={typeId} onChange={e => { setType(e.target.value); setSegment(""); }}>
            <option value="" disabled>Pilih jenis cuti</option>
            {options.types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Select label="Durasi cuti" name="segment" required value={segment} disabled={!type}
            onChange={e => setSegment(e.target.value as PaidSegment)}>
            <option value="" disabled>Pilih durasi</option>
            {type?.half_day && <><option value="AM">{durationLabels.AM}</option><option value="PM">{durationLabels.PM}</option></>}
            {type?.full_day && <option value="FULL">{durationLabels.FULL}</option>}
          </Select>
          <label className="block space-y-2 text-sm font-semibold">Alasan koreksi
            <textarea required minLength={3} maxLength={2000} name="reason" rows={3} className={fieldClass} />
          </label>
          <div aria-live="polite" aria-atomic="true">
            {selectionAllowed && <div className="space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
              <p className="font-semibold">Dampak koreksi</p>
              <dl className="space-y-1">
                <div className="flex justify-between gap-3"><dt>Saldo saat ini</dt><dd>{number.format(options.available)} hari</dd></div>
                <div className="flex justify-between gap-3"><dt>{difference < 0 ? "Pengurangan potongan" : "Potongan tambahan"}</dt><dd>{number.format(Math.abs(difference))} hari</dd></div>
                <div className="flex justify-between gap-3 font-semibold"><dt>Saldo setelah koreksi</dt><dd>{number.format(after)} hari</dd></div>
              </dl>
              {difference < 0 && after < options.available - difference && (
                <p>Pengembalian ke saldo tersedia mengikuti masa berlaku jatah asal.</p>
              )}
              <p>Rekap {date} menjadi {number.format(target)} hari cuti.</p>
              {after < 0 && <p className="font-medium text-amber-800">Saldo minus akan diperhitungkan saat jatah cuti bebas berikutnya terbit.</p>}
              {unchanged && <p>Pilih jenis atau durasi yang berbeda dari permohonan saat ini.</p>}
            </div>}
          </div>
          <Button type="submit" disabled={!selectionAllowed || unchanged || busy}>
            {busy ? "Menyimpan…" : "Simpan koreksi"}
          </Button>
        </fieldset>
      </form>}
  </details>;
}
