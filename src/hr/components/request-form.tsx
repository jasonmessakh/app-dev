"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/hr/components/button";
import { previewAction, submitAction } from "@/hr/actions/leave";
import { fieldClass, Notice, Select, Field } from "./fields";
import type { Preview } from "@/hr/leave-service";
import { isHourly, type Segment } from "@/hr/domain";
import { allowedDurations, durationLabels, formatRequestDuration, type DurationOptions } from "./duration-format";

interface TypeOption extends DurationOptions {
  id: string;
  name: string;
  category: string;
  deduction: string;
}
export default function RequestForm({ types }: { types: TypeOption[] }) {
  const [type, setType] = useState(types[0]?.id || ""),
    [preferredDuration, setDuration] = useState<Segment>("FULL"),
    [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [result, setResult] = useState<Preview | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [key] = useState(() => crypto.randomUUID());
  const rule = types.find(t => t.id === type);
  const durations = allowedDurations(rule);
  const segment = durations.includes(preferredDuration) ? preferredDuration : durations[0];
  const full = segment === "FULL";
  const freeOfCharge = segment && (isHourly(segment) || rule?.deduction === "NONE");
  const router = useRouter();
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  if (!types.length)
    return <Notice>Belum ada jenis pengajuan yang diaktifkan admin.</Notice>;
  return (
    <form
      className="space-y-6"
      onChange={() => {
        setDirty(true);
        setResult(null);
        setError("");
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const submitter = (e.nativeEvent as SubmitEvent)
          .submitter as HTMLButtonElement;
        setBusy(true);
        setError("");
        try {
          if (submitter?.value === "send" && result) {
            form.set("fingerprint", result.fingerprint);
            form.set("key", key);
            const r = await submitAction(form);
            if (r.ok && r.data) {
              setDirty(false);
              router.push(`/hr/requests/${r.data.id}`);
              router.refresh();
            } else setError(r.message);
          } else {
            const r = await previewAction(form);
            if (r.ok && r.data) setResult(r.data);
            else setError(r.message);
          }
        } catch {
          setError("Koneksi terputus. Coba lagi tanpa menutup halaman.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="space-y-6">
        <Select
          label="Jenis permohonan"
          name="type"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setDuration("FULL");
            setEnd(start);
          }}
        >
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.category} · {t.name}
            </option>
          ))}
        </Select>
        <Select name="segment" label="Durasi" value={segment ?? ""} required
          onChange={e => {
            setDuration(e.target.value as Segment);
            setEnd(start);
          }}>
          {durations.map(value => <option key={value} value={value}>{durationLabels[value]}</option>)}
        </Select>
        {freeOfCharge && <p className="text-sm font-semibold">Potongan saldo: 0 hari</p>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={full ? "Tanggal mulai" : "Tanggal pengajuan"} name="start"
            type="date" required value={start} onChange={e => {
              const next = e.target.value;
              setStart(next);
              if (!end || end === start || end < next) setEnd(next);
            }} />
          {full ? (
            <Field label="Tanggal selesai" name="end" type="date" required
              min={start || undefined} value={end} onChange={e => setEnd(e.target.value)} />
          ) : <input type="hidden" name="end" value={start} />}
        </div>
        <label className="block space-y-2 text-sm font-semibold">
          <span>Alasan permohonan</span>
          <textarea
            name="reason"
            minLength={3}
            maxLength={2000}
            rows={3}
            required
            className={fieldClass}
            placeholder="Tuliskan alasan secara singkat…"
          />
        </label>
        <Field
          label="Dokumen pendukung · PDF, JPG, PNG hingga 5 MB"
          name="proof"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
        />
        <Notice>
          Hari libur dihitung sesuai departemen dan kalender yayasan. Periksa
          rincian dan sumber saldo sebelum mengirim.
        </Notice>
      </fieldset>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {result && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-blue-200 bg-blue-50 p-5"
        >
          <h2 className="text-lg font-bold">Ringkasan perhitungan</h2>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {formatRequestDuration(segment, result.total)}
            {full && <span className="text-base">{result.counting === "CALENDAR" ? " kalender" : " efektif"}</span>}
          </p>
          <p className="mt-2 text-sm">
            {result.approver
              ? "Dikirim kepada Atasan 1."
              : "Dikirim ke antrean HRD karena atasan belum tersedia."}
          </p>
          {result.allocations.map((a) => {
            const b = result.balances.find((b) => b.id === a.entitlement_id)!;
            return (
              <p key={a.entitlement_id} className="mt-2 text-sm">
                Hak {b.year}: memakai {a.amount} hari · sisa tersedia{" "}
                {b.available - a.amount} hari.
              </p>
            );
          })}
          {result.requiresProof && (
            <p className="mt-2 font-semibold">
              Dokumen pendukung wajib dilampirkan.
            </p>
          )}
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold">
              Lihat rincian {result.days.length} tanggal
            </summary>
            <ul className="mt-3 max-h-72 space-y-2 overflow-auto text-sm">
              {result.days.map((d) => (
                <li className="flex justify-between gap-4" key={d.date}>
                  <span>
                    {d.date} · {d.reason}
                  </span>
                  <strong>{formatRequestDuration(segment, d.amount)}</strong>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          disabled={busy}
          type="submit"
          value="preview"
          variant={result ? "outline" : "default"}
          size="lg"
        >
          {busy ? "Memproses…" : "Hitung dan tinjau"}
        </Button>
        {result && (
          <Button disabled={busy} type="submit" value="send" size="lg">
            Kirim permohonan
          </Button>
        )}
      </div>
    </form>
  );
}
