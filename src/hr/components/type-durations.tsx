"use client";

import { useId, useState } from "react";
import { Card } from "@/app/admin/ui";
import { typeAction } from "@/hr/actions/admin";
import { isHourly, reportedDayAmount, segmentFraction } from "@/hr/domain";
import ActionForm from "./action-form";
import { Field, Select } from "./fields";
import type { DurationOptions } from "./duration-format";

export interface TypeRule extends DurationOptions {
  id: string;
  name: string;
  active: boolean;
  version: number;
  deduction: string;
  counting: string;
  max_days: number | string;
  proof_after: number | string;
  backdate_days: number | string;
}

const durations = [
  { field: "half_day", name: "half", label: "Setengah hari pagi atau siang", segment: "AM" },
  { field: "two_hours", name: "two_hours", label: "2 jam", segment: "H2" },
  { field: "four_hours", name: "four_hours", label: "4 jam", segment: "H4" },
  { field: "full_day", name: "full_day", label: "1 hari penuh", segment: "FULL" },
] as const;
const number = new Intl.NumberFormat("id-ID");
const checkStyle = "size-4 shrink-0 rounded accent-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

function editableRule(rule: TypeRule) {
  return {
    active: rule.active, counting: rule.counting, deduction: rule.deduction,
    half_day: rule.half_day, two_hours: rule.two_hours, four_hours: rule.four_hours, full_day: rule.full_day,
    max: String(Number(rule.max_days)), proof: String(Number(rule.proof_after)), backdate: String(Number(rule.backdate_days)),
  };
}

export default function TypeRuleForm({ rule }: { rule: TypeRule }) {
  const [serverVersion, setServerVersion] = useState(rule.version);
  const [saved, setSaved] = useState(() => editableRule(rule));
  const [draft, setDraft] = useState(saved);
  const canDeduct = draft.half_day || draft.full_day;
  const deduction = canDeduct ? draft.deduction : "NONE";
  const missingDuration = draft.active && !durations.some(({ field }) => draft[field]);
  const dirty = (Object.keys(saved) as (keyof typeof saved)[]).some(key => draft[key] !== saved[key]);
  const proofHint = useId();
  const caption = useId();

  if (rule.version !== serverVersion) {
    const latest = editableRule(rule);
    // A refresh can bring changes from another administrator. Keep locally edited fields.
    const edits = Object.entries(draft).filter(([key, value]) => value !== saved[key as keyof typeof saved]);
    setServerVersion(rule.version);
    setSaved(latest);
    setDraft({ ...latest, ...Object.fromEntries(edits) });
  }

  function edit<K extends keyof typeof draft>(field: K, value: (typeof draft)[K]) {
    setDraft(current => ({ ...current, [field]: value }));
  }

  async function save(form: FormData) {
    const result = await typeAction(form);
    if (result.ok) {
      const committed = { ...draft, deduction };
      setSaved(committed);
      setDraft(committed);
    }
    return result;
  }

  return (
    <Card className="@container">
      <ActionForm action={save} label="Simpan aturan" submitDisabled={missingDuration || !dirty}
        submitHint={missingDuration ? "Pilih minimal satu durasi untuk jenis aktif." : dirty ? "Ada perubahan." : ""}>
        <input type="hidden" name="id" value={rule.id} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
          <h2 className="text-lg font-semibold">{rule.name}</h2>
          <label className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm ${draft.active ? "bg-green-50 text-green-800" : "bg-gray-100 text-gray-700"}`}>
            <input type="checkbox" name="active" checked={draft.active} onChange={e => edit("active", e.target.checked)} className={checkStyle} />
            Aktifkan jenis ini
          </label>
        </div>

        <div className="grid gap-4 border-b border-gray-200 pb-4 @md:grid-cols-2">
          <Select label="Dasar hitung" name="counting" value={draft.counting} onChange={e => edit("counting", e.target.value)}>
            <option value="WORKING">Hari kerja efektif</option>
            <option value="CALENDAR">Seluruh hari kalender</option>
          </Select>
          <Field label="Maksimal hari per permohonan" name="max" type="number" min={0.5} max={366} step={0.5}
            value={draft.max} onChange={e => edit("max", e.target.value)} required />
          <div>
            <Field label="Wajib bukti jika lebih dari (hari)" name="proof" type="number" min={0} max={366} step={0.5}
              value={draft.proof} onChange={e => edit("proof", e.target.value)} aria-describedby={proofHint} required />
            <p id={proofHint} className="mt-1 text-xs text-gray-600">Isi 0 jika bukti opsional.</p>
          </div>
          <Field label="Batas mundur dalam hari" name="backdate" type="number" min={0} max={365} step={1}
            value={draft.backdate} onChange={e => edit("backdate", e.target.value)} required />
        </div>

        <Select label="Potongan saldo untuk setengah hari dan sehari penuh" name="deduction"
          disabled={!canDeduct} value={deduction} onChange={e => edit("deduction", e.target.value)}>
          <option value="NONE">Tidak memotong cuti bebas</option>
          <option value="FREE">Potong cuti bebas</option>
        </Select>
        {!canDeduct && <input type="hidden" name="deduction" value="NONE" />}

        <fieldset className="min-w-0">
          <legend className="font-semibold">Durasi yang diizinkan</legend>
          <p id={caption} className="mb-3 mt-1 text-sm text-gray-600">Contoh perhitungan untuk satu hari kerja yang disetujui.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" aria-label="Durasi dan dampak per hari kerja" aria-describedby={caption}>
              <thead className="bg-gray-50 text-xs text-gray-600">
                <tr>
                  <th scope="col" className="px-2 py-2">Durasi</th>
                  <th scope="col" className="px-2 py-2 text-right">Potongan saldo</th>
                  <th scope="col" className="px-2 py-2 text-right">Nilai di rekap</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {durations.map(({ field, name, label, segment }) => {
                  const enabled = draft[field];
                  const amount = segmentFraction(segment);
                  const deducts = deduction === "FREE" && !isHourly(segment);
                  return (
                    <tr key={field} className="border-b border-gray-200">
                      <th scope="row" className="px-2 py-1 text-left font-normal">
                        <label className="flex min-h-9 cursor-pointer items-center gap-2">
                          <input type="checkbox" name={name} checked={enabled} onChange={e => edit(field, e.target.checked)} className={checkStyle} />
                          {label}
                        </label>
                      </th>
                      <td className="px-2 py-2 text-right">{enabled ? number.format(deducts ? amount : 0) + " hari" : "Tidak tersedia"}</td>
                      <td className="px-2 py-2 text-right">{enabled ? number.format(reportedDayAmount(amount, deducts)) : "Tidak tersedia"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-gray-600">Izin 2 dan 4 jam selalu bebas potongan. Durasi singkat memakai satu tanggal. Sehari penuh dapat mencakup beberapa tanggal sesuai batas jenis pengajuan.</p>
        </fieldset>
      </ActionForm>
    </Card>
  );
}
