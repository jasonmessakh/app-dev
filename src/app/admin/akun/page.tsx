import Link from "next/link";
import { readSort, sortRows, type SortQuery } from "@/lib/admin-sort";
import { asc, eq, sql } from "drizzle-orm";
import { portalRoleLabels } from "@/lib/portal-roles";
import { requireRole } from "@/lib/auth";
import { profileRole } from "@/db/schema-core";
import { db } from "../../../db";
import { authAccount, type Role } from "../../../db/schema-auth";
import { btnCls, btnGhost, Card, detailLinkCls, inputCls, PageTitle, Table, Td } from "../ui";
import { buatAkun, ubahAkun } from "./actions";
import { accountsWithRole, isPortalRole, portalRoles } from "./role-filter";

const hrLabels: Record<string, string> = {
  karyawan: "Karyawan HR", atasan_1: "Atasan 1", atasan_2: "Atasan 2", hrd: "Admin HRD",
};

const messages: Record<string, string> = {
  dibuat: "Akun dibuat. Pengguna akan mengganti kata sandi saat pertama masuk.",
  disimpan: "Akses aplikasi tersimpan.",
  "sudah-ada": "Email sudah memiliki akun. Gunakan baris akun tersebut untuk mengatur aksesnya.",
  isian: "Lengkapi nama, email dan kata sandi awal minimal 8 karakter.",
  sandi: "Kata sandi pengganti harus memuat minimal 8 karakter.",
};

function RoleChoices({ selected = [] }: { selected?: Role[] }) {
  return <fieldset>
    <legend className="mb-2 font-medium">Peran aplikasi</legend>
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {portalRoles.map(role => <label key={role} className="inline-flex items-center gap-2">
        <input type="checkbox" name="roles" value={role} defaultChecked={selected.includes(role)} />
        {portalRoleLabels[role]}
      </label>)}
    </div>
  </fieldset>;
}

function hrRoleText(codes: string[]) {
  return codes.filter(r => Object.hasOwn(hrLabels, r)).map(r => hrLabels[r]).sort().join(", ");
}

export default async function Page({ searchParams }: { searchParams: Promise<SortQuery> }) {
  const actor = await requireRole(["admin"], "/admin/akun");
  const canEditHr = actor.roleCodes.includes("superadmin");
  const query = await searchParams;
  const { hasil, role, diLuarFilter } = query;
  const { key, dir } = readSort(query);
  const sortFields = key && <><input type="hidden" name="sort" value={key} /><input type="hidden" name="dir" value={dir} /></>;
  const filter = isPortalRole(role) ? role : undefined;
  const message = typeof hasil === "string" && Object.hasOwn(messages, hasil) ? messages[hasil] : undefined;
  const rows = await db.select({
    profileId: authAccount.profileId,
    id: authAccount.id,
    name: authAccount.name,
    email: authAccount.email,
    roles: authAccount.roles,
    codes: sql<string[]>`coalesce(array_agg(${profileRole.roleCode}) filter (where ${profileRole.roleCode} is not null), '{}'::text[])`,
  }).from(authAccount).leftJoin(profileRole, eq(profileRole.profileID, authAccount.profileId))
    .groupBy(authAccount.id).orderBy(asc(authAccount.name), asc(authAccount.id));
  const filtered = accountsWithRole(rows, filter);
  const accounts = sortRows(filtered, query, {
    name: a => a.name, email: a => a.email,
    roles: a => a.access.map(r => portalRoleLabels[r]).join(", "),
    hr: a => canEditHr ? hrRoleText(a.codes) : null,
  });

  return <div className="space-y-4">
    <PageTitle home="/admin/home" homeLabel="Pilih modul" title="Akun & Peran" />
    {message && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
      {message} {filter && diLuarFilter === "1" && (hasil === "disimpan" || hasil === "dibuat") &&
        "Akun tersebut berada di luar filter yang dipilih."}
    </p>}
    <Card title="Daftar akun">
      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        {sortFields}
        <label className="text-sm font-medium">Filter peran aplikasi
          <select key={filter ?? ""} name="role" defaultValue={filter ?? ""} className={inputCls}>
            <option value="">Semua peran</option>
            {portalRoles.map(r => <option key={r} value={r}>{portalRoleLabels[r]}</option>)}
          </select>
        </label>
        <button className={btnCls}>Terapkan</button>
        {filter && <Link className={btnGhost} href="/admin/akun">Reset filter</Link>}
      </form>
      <p className="mb-3 text-sm text-gray-600">{accounts.length} akun{filter && " dengan peran " + portalRoleLabels[filter]}</p>
      <Table head={["Akun", "Email", "Peran aplikasi", ...(canEditHr ? ["Kepegawaian"] : []), "Tindakan"]}
        sort={{ query, fields: ["name","email","roles", ...(canEditHr ? ["hr"] : []), null] }}>
        {accounts.map(a => <tr key={a.id}>
          <Td><strong>{a.name}</strong></Td><Td><span className="break-all">{a.email}</span></Td>
          <Td>{a.access.length ? <ul className="flex flex-wrap gap-1">
            {a.access.map(r => <li key={r} className="rounded bg-blue-50 px-2 py-1 text-xs text-blue-800">{portalRoleLabels[r]}</li>)}
          </ul> : "Belum ada peran aplikasi"}</Td>
          {canEditHr && <Td>
            <p className="mb-1 text-gray-600">{hrRoleText(a.codes) || "Belum ada peran HR"}</p>
            {a.profileId
              ? <Link className={detailLinkCls} href={`/admin/akun/${a.id}/pegawai`}>Data pegawai<span className="sr-only"> {a.name}</span></Link>
              : <span>Simpan akses aplikasi untuk menautkan profil.</span>}
          </Td>}
          <Td><details key={a.access.join(",")}><summary className="admin-disclosure">Kelola akses<span className="sr-only"> {a.name}</span></summary>
            <form action={ubahAkun} className="mt-3 grid min-w-48 gap-3">
              <input type="hidden" name="id" value={a.id} />
              {sortFields}
              <input type="hidden" name="roleFilter" value={filter ?? ""} />
              <RoleChoices selected={a.access} />
              <label>Sandi baru (opsional)
                <input name="password" type="password" minLength={8} autoComplete="new-password" className={inputCls} />
              </label>
              <button className={btnCls}>Simpan akses</button>
            </form>
          </details></Td>
        </tr>)}
        {!accounts.length && <tr><Td colSpan={canEditHr ? 5 : 4}>{filter ? "Tidak ada akun dengan peran ini." : "Belum ada akun."}</Td></tr>}
      </Table>
    </Card>
    <Card><details><summary className="admin-disclosure">Buat akun</summary>
      <form action={buatAkun} className="mt-4 grid max-w-2xl gap-4 text-sm">
        {sortFields}
        <input type="hidden" name="roleFilter" value={filter ?? ""} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Nama lengkap<input name="name" required className={inputCls} /></label>
          <label>Email<input name="email" type="email" required className={inputCls} /></label>
          <label>No. HP (opsional)<input name="phone" type="tel" className={inputCls} /></label>
          <label>Kata sandi awal (minimal 8 karakter)<input name="password" type="password" autoComplete="new-password" required minLength={8} className={inputCls} /></label>
        </div>
        <RoleChoices />
        <button className={btnCls + " justify-self-start"}>Buat akun</button>
      </form>
    </details></Card>
  </div>;
}
