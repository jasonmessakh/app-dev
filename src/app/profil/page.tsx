import Link from "next/link";
import { MobileIcon, MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { LogoutButton } from "@/components/logout-button";
import { logout } from "@/app/(staff)/login/actions";
import { ROLES } from "@/db/reference-data";
import { portalToProfile } from "@/lib/portal-roles";
import { currentPortalEntrance } from "@/lib/auth";
import ActionForm from "@/hr/components/action-form";
import { Field } from "@/hr/components/fields";
import { saveProfile } from "./actions";
import { fields, ownProfile, profileRevision } from "./profile-data";
import { profilePhotoSrc } from "./photo";

export const metadata = { title: "Profil · Yayasan Eunike" };

export default async function Profile({ searchParams }: {
  searchParams: Promise<{ ubah?: string; hasil?: string }>;
}) {
  const user = await requireMobileUser("/profil");
  const profile = await ownProfile(user.id);
  const params = await searchParams;
  const editing = params.ubah === "1" && !!profile;
  const name = profile?.full_name?.trim() || user.name;
  const photo = profilePhotoSrc(profile?.foto_profile ?? null);
  const codes = new Set([...user.roleCodes, ...user.roles.map(r => portalToProfile[r])]);
  const roles = ROLES.filter(role => codes.has(role.code));
  const portal = await currentPortalEntrance() === "staff" ? "staff" : "member";
  return <MobileShell active="profil">
    <h1 className="mb-4 text-3xl text-brand">{editing ? "Edit profil" : "Profil"}</h1>
    <div className="space-y-4">
      <section className="mobile-greeting flex items-center gap-4">
        {photo ? <img src={photo} referrerPolicy="no-referrer" alt="Foto profil" width={64} height={64}
          className="size-16 shrink-0 rounded-full bg-white object-cover" /> :
          <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-brand text-2xl font-bold text-white">{name.trim().charAt(0).toUpperCase()}</span>}
        <div className="min-w-0"><h2 className="break-words text-xl">{name}</h2>
          <p className="break-all text-sm">{user.email}</p></div>
      </section>
      {!editing && params.hasil === "tersimpan" && <p role="status" className="rounded-2xl bg-green-50 p-3 text-green-800">Profil berhasil disimpan.</p>}
      {profile && editing ? <section className="card">
        <ActionForm action={saveProfile} label="Simpan profil" submitVariant="brand" redirectTo="/profil?hasil=tersimpan">
          <input type="hidden" name="revision" value={profileRevision(profile)} />
          <Field name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input text-sm" label="Foto profil (JPG, PNG, WebP · maks. 5 MiB)" />
          {profile.foto_profile && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="remove_photo" />Hapus foto saat ini</label>}
          {fields.map(field => field.key === "alamat_rumah" ?
            <label key={field.key} className="block space-y-2 text-sm font-semibold"><span>{field.label}</span>
              <textarea className="input" rows={3} name={field.key} maxLength={field.limit} defaultValue={profile[field.key] ?? ""} /></label> :
            <Field key={field.key} className="input" name={field.key} label={field.label}
              type={field.key === "birthday" ? "date" : field.key === "profile_hp" ? "tel" : "text"}
              required={field.key === "full_name"} maxLength={field.limit}
              defaultValue={profile[field.key] ?? (field.key === "full_name" ? user.name : "")} />)}
        </ActionForm>
        <Link className="mt-4 inline-flex py-2 font-semibold text-brand" href="/profil">Batal</Link>
      </section> : profile ? <section className="card">
        <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-xl">Biodata</h2>
          <Link href="/profil?ubah=1" className="inline-flex min-h-11 items-center rounded-full border border-brand px-4 text-sm font-bold text-brand">Edit profil</Link></div>
        <dl className="divide-y divide-line">
          {[...fields.map(field => [field.label, profile[field.key]] as const),
            ["Email kontak", profile.profile_email], ["Kode anggota", profile.member_code], ["Virtual account", profile.va_account]
          ].map(([label, value]) => <div key={label} className="py-2"><dt className="text-sm text-muted">{label}</dt>
            <dd className="whitespace-pre-line break-words font-semibold">{value ?? "Belum tercatat"}</dd></div>)}
        </dl>
      </section> : <p className="card text-sm">Biodata belum terhubung ke akun ini. Hubungi pengelola akun untuk menautkan profil.</p>}
      {!editing && <>
        {roles.length > 0 && <section className="card"><h2 className="mb-3 text-xl">Peran dan penugasan</h2>
          <ul className="flex flex-wrap gap-2">{roles.map(role => <li className="rounded-full bg-lavender/40 px-3 py-1 text-xs font-bold" key={role.code}>{role.nama}</li>)}</ul>
        </section>}
        <Link href={`/password?portal=${portal}`} className="btn-outline flex w-full items-center gap-2"><MobileIcon name="sandi" />Ganti kata sandi</Link>
        <LogoutButton action={logout} className="min-h-12 w-full rounded-full border border-line bg-white font-semibold text-brand" />
      </>}
    </div>
  </MobileShell>;
}
