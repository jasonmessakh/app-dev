"use client";
import ComponentCard from "@/hr/components/component-card";
import ActionForm from "./action-form";
import { Field, Select, Check, Notice } from "./fields";
import { accountAction } from "@/hr/actions/admin";
interface Account {
  id: string;
  employee_id: string | null;
  full_name: string;
  email: string;
  code: string | null;
  department_id: string | null;
  manager_id: string | null;
  starts_on: string | null;
  ends_on: string | null;
  roles: string[];
  active: boolean;
}
export default function EmployeeEditor({ account: a, managers }: {
  account: Account;
  managers: { employee_id: string; full_name: string }[];
}) {
  return <ComponentCard title="Data pegawai dan akses HR">
        <ActionForm key={a.id} action={accountAction} label="Simpan data pegawai">
          <input type="hidden" name="id" value={a.id} />
          <Field
            label="Nama lengkap"
            name="name"
            defaultValue={a.full_name}
            required
          />
          <Field
            label="Email login"
            name="email"
            type="email"
            defaultValue={a.email}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Kode pegawai"
              name="code"
              defaultValue={a.code ?? ""}
              required
            />
            <Field
              label="Mulai bekerja"
              name="starts"
              type="date"
              defaultValue={a.starts_on ?? ""}
              readOnly={!!a.starts_on}
              required
            />
          </div>
          <Field
            label="Tanggal akhir bekerja (opsional)"
            name="ends"
            type="date"
            min={a.starts_on ?? undefined}
            defaultValue={a.ends_on ?? ""}
            aria-describedby="akhir-kerja"
          />
          <p id="akhir-kerja" className="text-sm text-gray-600">
            Kosongkan selama pegawai masih bekerja. Rekap HRD mencakup tahun terakhir pegawai bekerja.
          </p>
          <Select
            label="Departemen"
            name="department"
            defaultValue={a.department_id || ""}
          >
            <option value="">Tanpa departemen</option>
            {["EUNIKE", "EUREKA", "SK", "RSK"].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
          <Select
            label="Atasan 1"
            name="manager"
            defaultValue={a.manager_id || ""}
          >
            <option value="">Belum ditentukan · antrean HRD</option>
            {managers.map((u) => (
                <option value={u.employee_id} key={u.employee_id}>
                  {u.full_name}
                </option>
              ))}
          </Select>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Peran kepegawaian</legend>
            <div className="grid grid-cols-2">
              {["KARYAWAN", "ATASAN_1", "ATASAN_2", "HRD"].map(
                (r) => (
                  <Check
                    key={r}
                    name="roles"
                    label={r === "HRD" ? "Admin HRD" : r.replaceAll("_", " ")}
                    value={r}
                    checked={a.roles.includes(r)}
                  />
                ),
              )}
            </div>
          </fieldset>
          <Check name="active" label="Akun login aktif untuk semua modul" checked={a.active ?? true} />
          <Notice>
            Perubahan unit berlaku mulai hari ini. Atasan 2 belum menjadi tahap persetujuan.
          </Notice>
        </ActionForm>
      </ComponentCard>;
}
