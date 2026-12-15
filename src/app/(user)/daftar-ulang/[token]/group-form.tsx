"use client";
import { Fragment, useActionState, useEffect } from "react";
import type { RegistrationGroup } from "../../../../lib/sk-groups";
import { kirimDU } from "./actions";

export type DUFormState = {
  error?: string;
  errors?: Record<string, string>;
  groups?: RegistrationGroup[];
  reload?: boolean;
  draft?: { values: Record<string, string>; selections: Record<string, string[]>; id: string };
};

export type DUField = { name: string; label: string; type: string; value: string };
export type DUSection = { title: string; prefix: string; parent: boolean; fields: DUField[]; groupIds: string[]; hasUnavailableGroups: boolean };

type Props = {
  token: string; memberPath?: string; filledAt: string; previouslyFilled: boolean; period: string;
  familyFields: DUField[]; sections: DUSection[]; groups: RegistrationGroup[];
};

const inputClass = "w-full rounded-2xl border border-line bg-white px-4 py-3 text-base outline-none focus:border-brand";

export function GroupForm({ token, memberPath, filledAt, previouslyFilled, period, familyFields, sections, groups }: Props) {
  const permalink = memberPath ?? `/daftar-ulang/${token}`;
  const [state, action, pending] = useActionState(kirimDU, {} as DUFormState, permalink);
  const available = state.groups ?? groups;
  const catalogs = {
    parent: new Map<string, { title: string; groups: RegistrationGroup[] }>(),
    child: new Map<string, { title: string; groups: RegistrationGroup[] }>(),
  };
  for (const group of available) {
    const categories = catalogs[group.audience];
    const category = categories.get(group.typeId) ?? { title: group.typeName, groups: [] };
    category.groups.push(group);
    categories.set(group.typeId, category);
  }
  const missingCatalog = (sections.some(s => s.parent) && !catalogs.parent.size) || (sections.some(s => !s.parent) && !catalogs.child.size);
  useEffect(() => {
    const firstError = Object.keys(state.errors ?? {})[0];
    if (firstError) document.getElementById(firstError)?.focus();
  }, [state]);

  function field({ name, label, type, value }: DUField) {
    const error = state.errors?.[name];
    const props = {
      name, id: name, className: inputClass, defaultValue: state.draft?.values[name] ?? value,
      "aria-invalid": !!error, "aria-describedby": error ? name + "-error" : undefined,
    };
    return <label key={name} className="block"><span className="mb-1 block text-sm font-semibold">{label}</span>
      {type === "gender" ? <select {...props}><option value="">Pilih</option><option>Laki-laki</option><option>Perempuan</option></select>
        : <input {...props} type={type} readOnly={!!memberPath && /^a\d+\.(fullName|birthDate)$/.test(name)} />}
      {error && <span id={name + "-error"} className="text-sm text-red-700">{error}</span>}
    </label>;
  }

  function personSection(section: DUSection) {
    const { prefix } = section;
    const categories = section.parent ? catalogs.parent : catalogs.child;
    const key = prefix + ".groupIds";
    const error = state.errors?.[key];
    const selected = state.draft?.selections[prefix] ?? section.groupIds;
    return <section key={prefix} className="card space-y-4">
      <h2 className="text-lg font-bold">{section.title}</h2>
      {section.parent && <p className="text-sm text-muted">Gunakan email pribadi orang tua ini untuk login Member. Periksa juga nama lengkap dan tanggal lahir.</p>}
      {section.fields.map(field)}
      <fieldset id={key} tabIndex={-1} aria-describedby={error ? key + "-error" : undefined} className="min-w-0 space-y-2">
        <legend className="text-sm font-semibold">Grup {section.title}</legend>
        <p className="text-sm text-muted">Pilih setidaknya satu grup untuk orang yang didaftarkan.{section.parent && " Untuk KTB Kelompok, pilih maksimal satu grup."}</p>
        {!state.draft && section.hasUnavailableGroups && <p className="text-sm text-red-700">Salah satu pilihan sebelumnya sudah tidak tersedia. Periksa kembali grup orang ini.</p>}
        {error && <p id={key + "-error"} className="text-sm text-red-700">{error}</p>}
        {!categories.size && <p className="text-sm text-red-700">Belum tersedia grup aktif untuk biodata ini. Hubungi BPE untuk melengkapi pilihan.</p>}
        {[...categories].map(([typeId, category]) => <div key={typeId} className="rounded-2xl border border-line p-3">
          <p className="mb-1 text-sm font-bold">{category.title}</p>
          {category.groups.map(group => <label key={group.id} className="flex min-h-11 items-center gap-3 py-2">
            <input type="checkbox" className="h-5 w-5 shrink-0 accent-brand" name={key} value={group.id}
              defaultChecked={selected.includes(group.id)} />
            <span className="min-w-0 break-words">{group.name}</span>
          </label>)}
        </div>)}
      </fieldset>
    </section>;
  }

  return <form action={action} className="space-y-5">
    <input type="hidden" name="token" value={token} />
    <input type="hidden" name="filledAt" value={filledAt} />
    <div className="rounded-3xl bg-brand p-5 text-peach">
      <h1 className="text-2xl font-extrabold">Daftar Ulang</h1>
      <p className="mt-1 text-sm opacity-90">{memberPath
        ? "Lengkapi data anak yang didaftarkan. Akun dan grup pribadi orang tua tetap sama. Pendamping mengikuti pengaturan grup anak."
        : "Sebagian data sudah kami isikan dari pendaftaran. Silakan periksa dan lengkapi."}</p>
      {previouslyFilled && <p className="mt-3 rounded-2xl bg-white/20 p-2 text-sm">Form ini sudah pernah dikirim. Anda masih bisa memperbaikinya.</p>}
    </div>
    {state.error && <div role="alert" className="rounded-2xl bg-red-50 p-3 text-sm text-red-700">{state.error}
      {state.reload && <a className="ml-1 font-bold underline" href={permalink}>Buka isian terbaru</a>}
    </div>}
    <Fragment key={state.draft?.id ?? "initial"}>
    {!memberPath && <section className="card space-y-4"><h2 className="text-lg font-bold">Keluarga</h2>
      {familyFields.map(field)}
    </section>}
    {sections.filter(s => s.parent).map(personSection)}
    {sections.some(s => !s.parent) && <p className="rounded-2xl bg-pink p-3 text-sm">Komitmen persembahan anak berlaku untuk periode <b>{period}</b>. Isi nominal dalam Rupiah tanpa titik.</p>}
    {sections.filter(s => !s.parent).map(personSection)}
    </Fragment>
    <button className="btn w-full" disabled={pending || missingCatalog || state.reload}>{pending ? "Mengirim…" : "Kirim Daftar Ulang"}</button>
  </form>;
}
