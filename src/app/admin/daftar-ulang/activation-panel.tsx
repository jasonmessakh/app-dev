import { SortMenu } from "@/components/admin-sort";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import Link from "next/link";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "../../../db";
import { isDemoParentAccount } from "../../../db/demo/parent-access";
import { family, group, groupAttendancePolicy, groupType, registrationSK } from "../../../db/schema";
import type { daftarUlang } from "../../../db/schema-admin";
import type { DUData } from "../../../lib/daftar-ulang";
import { isRegistrationTypeAllowed, readGroupIds } from "../../../lib/sk-groups";
import { applicationOwner } from "@/lib/sk-household";
import { matchFamily } from "../../../lib/sk-family-match";
import { btnCls, btnGhost, inputCls } from "../ui";
import { aktifkanDU } from "./actions";

const messages = new Map([
  ["period", "Keluarga ini sudah memiliki pengajuan pada periode yang sama. Periksa riwayat Pendaftaran Anak sebelum melanjutkan."],
  ["child", "Periksa nama dan tanggal lahir anak. Ada isian ganda atau kecocokan dengan profil anak yang perlu dikonfirmasi."],
  ["family-companion", "Periksa relasi anak dan orang tua pada keluarga yang dipilih. Super Admin perlu memverifikasi relasi sebelum aktivasi dapat dilanjutkan."],
  ["review", "Periksa kembali pilihan keluarga."],
  ["shared-email", "Ayah dan ibu menggunakan email yang sama. Konfirmasikan email pribadi masing-masing sebelum menyiapkan akses."],
  ["parent-data", "Periksa nama orang tua, email pribadi dan tanggal lahir. Keluarga dapat memperbaiki daftar ulang selama statusnya terisi. Untuk data lama yang sudah aktif, minta Super Admin memverifikasi identitas."],
  ["identity", "Identitas orang tua dan akun yang sudah ada tidak cocok atau memiliki beberapa kandidat. Periksa nama, email, tanggal lahir dan pilihan keluarga. Minta Super Admin merekonsiliasi data jika masih berbeda."],
  ["retry", "Data akun berubah ketika proses berjalan. Muat ulang dan periksa kembali."],
  ["inactive", "Ada akun lama yang dinonaktifkan. Hubungi Super Admin untuk pemeriksaan status akun."],
  ["data-changed", "Keluarga memperbarui formulir setelah panel dibuka. Periksa kembali isian terbaru sebelum mengaktifkan."],
  ["ktb-membership", "Setiap orang hanya dapat memiliki satu KTB Kelompok aktif sebagai anggota atau pengurus. Pilih KTB yang sudah diikuti. Untuk berpindah, periksa penugasan lama di Manajemen Grup terlebih dahulu."],
  ["group-membership", "Ada riwayat keanggotaan grup yang perlu diperiksa. Konfirmasikan status keanggotaannya kepada pengelola grup sebelum mengaktifkan daftar ulang."],
  ["state", "Status atau data pendaftaran telah berubah. Periksa status terakhir sebelum melanjutkan."],
]);

type Props = {
  du: Pick<typeof daftarUlang.$inferSelect, "id" | "registrationSKID" | "data" | "status" | "filledAt">;
  origin: "daftar-ulang" | "detail";
  issue?: string;
  query: SortQuery;
};

export async function ActivationPanel({ du, origin, issue, query }: Props) {
  const message = issue && messages.get(issue);
  const data = du.data as unknown as DUData | null;
  const complete = data?.suami && data.istri && Array.isArray(data.anak);
  const link = await applicationOwner(db, du.registrationSKID);
  const [reg] = await db.select({ member: registrationSK.isMember }).from(registrationSK).where(eq(registrationSK.id, du.registrationSKID));
  const [bound] = link ? await db.select({ id: family.id, name: family.familyName }).from(family).where(eq(family.id, link.familyId)) : [];
  const familyMatch = bound ? { automatic: bound.id, candidates: [bound], review: false }
    : complete && du.status === "terisi" ? await matchFamily(db, data) : null;
  const returning = !!(link || reg?.member || familyMatch?.automatic);
  const people = complete ? [
    { role: "Ayah", audience: "parent" as const, person: data.suami },
    { role: "Ibu", audience: "parent" as const, person: data.istri },
    ...data.anak.map((person, i) => ({ role: `Anak ${i + 1}`, audience: "child" as const, person })),
  ].filter(({ person, audience }) => person?.fullName?.trim() && (!returning || audience === "child")) : [];
  const selections = people.map(({ role, audience, person }) => ({ role, audience, person, ids: readGroupIds(person.groupIds) ?? [] }));
  const selectedIds = [...new Set(selections.flatMap(s => s.ids))];
  const showReview = du.status === "terisi" || (du.status === "aktif" && selectedIds.length > 0);
  const groups = showReview && selectedIds.length ? await db.select({
    id: group.id, name: group.groupName, typeId: group.groupTypeID, typeName: groupType.groupTypeName, active: group.isActive,
    companions: groupAttendancePolicy.trackCompanions,
  }).from(group).innerJoin(groupAttendancePolicy, eq(groupAttendancePolicy.groupId, group.id))
    .leftJoin(groupType, eq(group.groupTypeID, groupType.id)).where(inArray(group.id, selectedIds)) : [];
  const groupMap = new Map(groups.map(g => [g.id, g]));
  const members = selections.map(({ role, audience, person, ids }) => ({ role, audience, person, groups: ids.map(id => groupMap.get(id)) }));
  const companionNames = groups.filter(g => g.companions && g.active && selections.some(s =>
    s.audience === "child" && s.ids.includes(g.id))).map(g => g.name?.trim() || "Grup tanpa nama");
  const orderedMembers = sortRows(members, query, {
    peran: r => r.role, nama: r => r.person.fullName, email: r => r.person.email, lahir: r => r.person.birthDate,
    grup: r => r.groups.map(g => g?.name).filter(Boolean).join(", "),
  }, "keluarga");
  const invalidGroups = members.some(({ audience, groups }) => !groups.length ||
    groups.some(g => !g?.active || !isRegistrationTypeAllowed(audience, g.typeId)));
  const canActivate = du.status === "terisi" && complete && members.length > 0 && !invalidGroups;
  const match = canActivate ? familyMatch : null;
  const choices = match?.review ? await db.select({ id: family.id, name: family.familyName, address: family.familyAddress })
    .from(family).orderBy(asc(family.familyName)) : [];
  const demoCredentials = !returning && du.status === "aktif" && data && (
    await isDemoParentAccount(db, du.registrationSKID, data.suami?.email ?? "") ||
    await isDemoParentAccount(db, du.registrationSKID, data.istri?.email ?? "")
  );
  const fields = <>
    <input type="hidden" name="duId" value={du.id} />
    <input type="hidden" name="origin" value={origin} />
  </>;

  return <div className="space-y-3 text-sm">
    {message && <p role="alert" className="text-red-700">{message}{issue === "ktb-membership" && <> <Link href="/admin/group" className="admin-text-action">Buka Manajemen Grup</Link></>}</p>}
    {canActivate && (issue === "group" || issue === "groups-missing") && <p role="status">Pilihan grup saat aktivasi sebelumnya belum dapat digunakan. Periksa kembali pilihan keluarga yang tampil sekarang.</p>}
    {du.status === "menunggu" && <p>Menunggu keluarga mengisi formulir daftar ulang.</p>}
    {returning && <p role="status">Pendaftaran anak dari keluarga lama. Akun dan grup pribadi orang tua tetap sama. Pendamping mengikuti pengaturan grup anak.</p>}
    {showReview && members.length > 1 && <SortMenu query={query} scope="keluarga" fields={[["peran","Peran"],["nama","Nama"],["email","Email"],["lahir","Tanggal lahir"],["grup","Grup pilihan"]]} />}
    {showReview && members.length > 0 && <dl className="space-y-3 rounded-lg bg-gray-50 p-3">
      {orderedMembers.map(({ role, audience, person, groups }) => <div key={role}>
        <dt className="font-medium">{role} · {person.fullName}</dt>
        <dd className="break-words">{[person.email, person.birthDate].filter(Boolean).join(" · ")}</dd>
        <dd className="text-gray-700">Grup pilihan: {groups.length ? groups.map((g, i) => <span key={i}>
          {i > 0 && ", "}{g ? <>{g.name?.trim() || "Grup tanpa nama"} ({g.typeName?.trim() || "Tanpa jenis"}){!g.active && <strong className="text-red-700"> · Nonaktif</strong>}
            {du.status === "terisi" && g.active && !isRegistrationTypeAllowed(audience, g.typeId) && <strong className="text-red-700"> · Tipe grup tidak tersedia untuk biodata ini</strong>}</>
            : <strong className="text-red-700">Grup sudah tidak tersedia</strong>}
        </span>) : <strong className="text-amber-700">Pilihan grup belum lengkap</strong>}</dd>
      </div>)}
      {data?.address && <div><dt className="text-xs text-gray-500">Alamat keluarga</dt><dd>{data.address}</dd></div>}
    </dl>}
    {du.status === "terisi" && !canActivate &&
      <div role="alert" className="space-y-2 rounded-lg bg-amber-50 p-3 text-amber-900">
        <p>{invalidGroups
          ? "Minta keluarga membuka kembali formulir daftar ulang dan memperbarui pilihan grup pada biodata yang ditandai."
          : "Isian keluarga belum lengkap. Minta keluarga memeriksa formulir daftar ulang."}</p>
        {origin === "daftar-ulang" ? <Link className="admin-text-action" href={`/admin/pendaftaran/${du.registrationSKID}`}>Buka detail untuk membagikan tautan formulir</Link>
          : <p>Gunakan tautan Kirim WA pada panel ini untuk membagikan kembali formulir.</p>}
      </div>}
    {canActivate && match && <form action={aktifkanDU} className="space-y-4">
      {fields}
      {companionNames.length > 0 && <p>Ayah dan ibu yang terverifikasi pada keluarga ini akan tercatat sebagai pendamping di {companionNames.join(", ")}. Kehadiran setiap orang dicatat saat pertemuan.</p>}
      <input type="hidden" name="reviewedAt" value={du.filledAt?.toISOString() ?? ""} />
      {match.automatic ? <>
        <input type="hidden" name="reviewFamily" value={`auto:${match.automatic}`} />
        <p>Keluarga lama cocok: {match.candidates[0].name}. Profil orang tua akan digunakan kembali.</p>
      </> : <label className="block font-medium">Periksa nama dan alamat keluarga, lalu konfirmasi
        <select className={inputCls} name="reviewFamily" required defaultValue="">
          <option value="">Pilih hasil pemeriksaan</option>
          {choices.map(f => <option key={f.id} value={f.id}>{match.candidates.some(c => c.id === f.id) ? "Kemungkinan cocok: " : ""}{f.name} · {f.address || "Alamat belum diisi"} · {f.id.slice(0, 8)}</option>)}
          {!returning && <option value="new">Sudah diperiksa, ini keluarga baru</option>}
        </select></label>}
      <button className={`${btnCls} w-full`}>Aktifkan daftar ulang</button>
    </form>}
    {du.status === "aktif" && <>
      <p className="text-green-700">Pendaftaran SK selesai. Keluarga dan profil sudah aktif.</p>
      {!returning && <>
      {issue === "ready" && <p role="status">Akses Member orang tua sudah siap.</p>}
      <p>Saat pertemuan, sampaikan alamat <a href="/masuk/member" className="admin-text-action">Masuk Member</a> dan gunakan email masing-masing. {demoCredentials
        ? "Gunakan sandi demo untuk akun baru dengan email latihan. Untuk email lain, gunakan tanggal lahir dengan format MM-DD-YYYY."
        : "Akun baru memakai tanggal lahir dengan format MM-DD-YYYY."} Ganti sandi awal saat pertama masuk. Pemilik akun lama memakai sandi yang biasa digunakan.</p>
      <form action={aktifkanDU}>{fields}
        <input type="hidden" name="reviewFamily" value="provision-active" />
        <button className={btnGhost}>Periksa dan lengkapi akses Member orang tua</button>
      </form>
      </>}
    </>}
  </div>;
}
