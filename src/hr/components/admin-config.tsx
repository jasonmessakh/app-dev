import { randomUUID } from "node:crypto";
import ActionForm from "./action-form";
import { Field, Select, Check, Notice, fieldClass } from "./fields";
import ComponentCard from "@/hr/components/component-card";
import {
  policyAction,
  calendarAction,
  mandatoryAction,
} from "@/hr/actions/admin";
import TypeRuleForm, { type TypeRule } from "./type-durations";
import { today } from "@/hr/domain";
export function Department({ all = false }: { all?: boolean }) {
  return (
    <Select label="Departemen" name="department">
      {all && <option value="">Seluruh yayasan</option>}
      {["EUNIKE", "EUREKA", "SK", "RSK"].map((d) => (
        <option key={d}>{d}</option>
      ))}
    </Select>
  );
}
export function PolicyForm() {
  const year = Number(today().slice(0, 4));
  return (
    <ComponentCard
      title="Terbitkan atau sesuaikan hak tahunan"
      desc="Kuota diterapkan kepada karyawan aktif pada departemen terpilih."
    >
      <ActionForm action={policyAction} preview label="Terapkan kuota tahunan">
        <Department />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            label="Tahun hak"
            name="year"
            type="number"
            defaultValue={year}
            required
          />
          <Field
            label="Cuti bebas"
            name="free"
            type="number"
            min={0}
            max={366}
            step={0.5}
            defaultValue={8}
            required
          />
          <Field
            label="Cuti wajib"
            name="mandatory"
            type="number"
            min={0}
            max={366}
            step={0.5}
            defaultValue={7}
            required
          />
        </div>
        <Field
          label="Batas pemakaian cuti bebas"
          name="expiry"
          type="date"
          defaultValue={`${year + 1}-03-31`}
          required
        />
        <Notice>
          Saldo terpakai tetap tersimpan. Penurunan kuota yang melebihi saldo
          tersedia akan ditolak. Kuota diberikan penuh; prorata dan pengecualian
          individu belum tersedia.
        </Notice>
      </ActionForm>
    </ComponentCard>
  );
}
export function TypeForms({ types }: { types: TypeRule[] }) {
  if (!types.length) {
    return <p className="text-sm text-gray-600">Belum ada jenis pengajuan.</p>;
  }
  return (
    <div className="grid items-start gap-5 2xl:grid-cols-2">
      {types.map(rule => <TypeRuleForm key={rule.id} rule={rule} />)}
    </div>
  );
}
export function CalendarForms() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ComponentCard title="Tambah atau perbarui hari libur">
        <ActionForm action={calendarAction} label="Simpan hari libur">
          <input type="hidden" name="operation" value="holiday" />
          <Field label="Tanggal" name="date" type="date" required />
          <Department all />
          <Field label="Nama hari libur" name="name" required />
          <Select label="Jenis hari libur" name="kind">
            <option value="NATIONAL">Libur nasional</option>
            <option value="FOUNDATION">Libur yayasan tanpa potongan</option>
            <option value="COLLECTIVE">
              Cuti bersama yang diberlakukan yayasan
            </option>
          </Select>
          <Field
            label="Sumber resmi atau keputusan yayasan"
            name="source"
            required
          />
          <Notice>
            Masukkan hanya cuti bersama yang benar-benar diberlakukan yayasan.
            Perubahan data membuat kalender perlu diverifikasi ulang.
          </Notice>
        </ActionForm>
      </ComponentCard>
      <ComponentCard title="Verifikasi kalender tahunan">
        <ActionForm action={calendarAction} label="Simpan verifikasi">
          <input type="hidden" name="operation" value="verify" />
          <Field
            label="Tahun"
            name="year"
            type="number"
            defaultValue={Number(today().slice(0, 4))}
            required
          />
          <Check
            label="Seluruh hari libur sudah diperiksa dan lengkap"
            name="verified"
          />
          <Notice>
            Pengajuan hanya dapat dikirim pada tahun dengan kalender
            terverifikasi. Jadwal mingguan sudah mengikuti empat departemen.
          </Notice>
        </ActionForm>
      </ComponentCard>
    </div>
  );
}
export function MandatoryForm() {
  return (
    <ComponentCard
      title="Penetapan cuti wajib"
      desc="Diterapkan otomatis hanya pada hari kerja efektif tiap karyawan."
    >
      <ActionForm
        action={mandatoryAction}
        preview
        label="Publikasikan cuti wajib"
      >
        <input type="hidden" name="key" value={randomUUID()} />
        <Department />
        <Field
          label="Tahun"
          name="year"
          type="number"
          defaultValue={Number(today().slice(0, 4))}
          required
        />
        <label className="block space-y-2 text-sm font-semibold">
          <span>Tanggal · satu tanggal YYYY-MM-DD per baris</span>
          <textarea
            className={fieldClass}
            rows={7}
            name="dates"
            placeholder="2026-12-24"
            required
          />
        </label>
        <Notice>
          Pastikan daftar tanggal sudah benar. Hari libur tidak memotong kuota.
          Konflik dengan pengajuan aktif atau kuota tidak cukup membatalkan
          seluruh publikasi tanpa perubahan parsial.
        </Notice>
      </ActionForm>
    </ComponentCard>
  );
}
