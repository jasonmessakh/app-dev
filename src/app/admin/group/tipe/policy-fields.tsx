"use client";

import { useState } from "react";
import type { AttendancePolicy } from "@/group-management/queries";
import { inputCls } from "../../ui";

export function PolicyFields({ policy }: { policy: AttendancePolicy }) {
  const [context, setContext] = useState(policy.trackCompanions ? "family" : policy.childClass ? "children" : "regular");
  const [roster, setRoster] = useState(policy.splitOfficers ? "separate" : policy.includeOfficers ? "combined" : "members");
  const childClass = context !== "regular";
  return <fieldset className="grid gap-2">
    <legend className="mb-2 font-semibold">Aturan absensi dan laporan</legend>
    <label>Jenis peserta
      <select name="policyClass" className={inputCls} value={context} onChange={event => setContext(event.target.value)}>
        <option value="regular">Anggota grup</option>
        <option value="children">Kelas anak tanpa pendamping</option>
        <option value="family">Kelas anak dengan pendamping keluarga</option>
      </select>
    </label>
    <label>Peserta yang diabsen dan dilaporkan
      <select name="policyRoster" className={inputCls} value={roster} onChange={event => setRoster(event.target.value)}>
        <option value="members">{childClass ? "Anak saja" : "Anggota saja"}</option>
        <option value="combined">{childClass ? "Anak dan guru dalam satu laporan" : "Anggota dan pengurus dalam satu laporan"}</option>
        <option value="separate">{childClass ? "Anak dan guru dalam laporan terpisah" : "Anggota dan pengurus dalam laporan terpisah"}</option>
      </select>
    </label>
    {context === "family" && <p>Pendamping dicatat tersendiri pada sesi anak.</p>}
    <p className="text-gray-600">Aturan berlaku mulai sesi berikutnya untuk seluruh grup bertipe ini.</p>
  </fieldset>;
}
