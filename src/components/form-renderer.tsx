"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { registrationSteps } from "../forms/registration-steps";
import { opts, type Field, type FormDef } from "../forms/types";
import type { FormState } from "../lib/form-parse";

type Props = {
  def: FormDef;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  defaults?: Record<string, string>;
  hidden?: Record<string, string>;
  draftKey?: string;
  locked?: string[];
};

export function FormRenderer({ def, action, defaults = {}, hidden = {}, draftKey, locked = [] }: Props) {
  const [state, formAction, pending] = useActionState(action, { ok: false });
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, string | string[]>>(defaults);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const sections = registrationSteps(def, values.keputusan).sections;
  const total = sections.length;

  useEffect(() => {
    if (state.ok && state.successPath) {
      if (draftKey) localStorage.removeItem(draftKey);
      router.replace(state.successPath);
    }
  }, [state, draftKey, router]);

  // Pulihkan draft dari perangkat
  useEffect(() => {
    if (!draftKey) return;
    const saved = localStorage.getItem(draftKey);
    if (saved) setValues((v) => ({ ...JSON.parse(saved), ...v }));
  }, [draftKey]);

  // Lompat ke bagian yang berisi error dari server
  useEffect(() => {
    if (!state.fieldErrors) return;
    const first = Object.keys(state.fieldErrors)[0];
    const idx = def.sections.findIndex((s) => s.fields.some((f) => f.name === first));
    if (idx >= 0) setStep(idx);
  }, [state, def]);

  const update = (name: string, val: string | string[]) =>
    setValues((v) => { const n = { ...v, [name]: val }; if (draftKey) localStorage.setItem(draftKey, JSON.stringify(n)); return n; });

  const visible = (f: Field) => !f.showIf || values[f.showIf.name] === f.showIf.equals;

  const next = () => {
    const sec = formRef.current?.querySelector<HTMLElement>(`[data-step="${step}"]`);
    const inputs = sec?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select");
    if (inputs) for (const el of Array.from(inputs)) if (!el.checkValidity()) { el.reportValidity(); return; }
    setStep((s) => Math.min(s + 1, total - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <form ref={formRef} action={formAction} className="space-y-6">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}

      <div>
        <div className="mb-2 flex justify-between text-sm text-muted">
          <span>Bagian {step + 1} dari {total}</span><span>{def.sections[step].title}</span>
        </div>
        <div className="h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${((step + 1) / total) * 100}%` }} /></div>
      </div>

      {sections.map((s, i) => (
        <section key={s.title} data-step={i} hidden={i !== step} className="card space-y-5">
          <div><h2 className="text-xl font-semibold">{s.title}</h2>{s.description && <p className="mt-1 text-sm text-muted">{s.description}</p>}</div>
          {s.fields.filter(visible).map((f) => (
            <FieldInput key={f.name} f={f} locked={locked.includes(f.name)} value={values[f.name]} onChange={update} error={state.fieldErrors?.[f.name]} />
          ))}
        </section>
      ))}

      {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}

      <div className="flex justify-between gap-3">
        <button type="button" className="btn-outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>Kembali</button>
        {step < total - 1
          ? <button key="next" type="button" className="btn" onClick={next}>Lanjut</button>
          : <button key="send" type="submit" className="btn" disabled={pending}>{pending ? "Mengirim..." : total < def.sections.length ? "Simpan keputusan" : "Kirim"}</button>}
      </div>
    </form>
  );
}

function FieldInput({ f, value, onChange, error, locked }: { f: Field; locked: boolean; value?: string | string[]; onChange: (n: string, v: string | string[]) => void; error?: string }) {
  const v = value ?? (f.type === "checkbox" ? [] : "");
  const fieldId = `field-${f.name}`;
  const label = <span className="font-medium">{f.label}{f.required && <span className="text-red-600"> *</span>}</span>;
  let input: React.ReactNode;

  if (f.type === "radio") input = (
    <div className="mt-2 grid gap-2">
      {opts(f).map((o) => (
        <label key={o.value} className={`choice ${v === o.value ? "choice-on" : ""}`}>
          <input type="radio" name={f.name} value={o.value} required={f.required} checked={v === o.value} onChange={() => onChange(f.name, o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>);
  else if (f.type === "checkbox") input = (
    <div className="mt-2 grid gap-2">
      {opts(f).map((o) => { const arr = v as string[]; const on = arr.includes(o.value); return (
        <label key={o.value} className={`choice ${on ? "choice-on" : ""}`}>
          <input type="checkbox" name={f.name} value={o.value} checked={on}
            onChange={() => onChange(f.name, on ? arr.filter((x) => x !== o.value) : [...arr, o.value])} />
          <span>{o.label}</span>
        </label>); })}
    </div>);
  else if (f.type === "select") input = (
    <select id={fieldId} name={f.name} required={f.required} className="input mt-2" value={v as string} onChange={(e) => onChange(f.name, e.target.value)}>
      <option value="">Pilih...</option>
      {opts(f).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>);
  else if (f.type === "textarea") input = (
    <textarea id={fieldId} name={f.name} required={f.required} rows={4} className="input mt-2" value={v as string} onChange={(e) => onChange(f.name, e.target.value)} />);
  else if (f.type === "file") input = (
    <input type="file" id={fieldId} name={f.name} accept="image/*,application/pdf" required={f.required} className="input mt-2" />);
  else input = (
    <input type={f.type} readOnly={locked} id={fieldId} name={f.name} required={f.required} className="input mt-2" value={v as string}
      inputMode={f.type === "tel" ? "tel" : undefined} onChange={(e) => onChange(f.name, e.target.value)} />);

  return (
    <div>
      {f.type === "radio" || f.type === "checkbox" ? <span className="block">{label}</span> : <label className="block" htmlFor={fieldId}>{label}</label>}
      {f.help && <p className="text-sm text-muted">{f.help}</p>}
      {input}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
