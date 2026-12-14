import { createHash } from "node:crypto";
import sharp from "sharp";
import { pool, transaction, type Db } from "@/hr/db";
import { BusinessError, ensure } from "@/hr/domain";

export const fields = [
  { key: "full_name", label: "Nama lengkap", limit: 240 },
  { key: "first_name", label: "Nama depan", limit: 120 },
  { key: "last_name", label: "Nama belakang", limit: 120 },
  { key: "gender", label: "Jenis kelamin", limit: 80 },
  { key: "birthday", label: "Tanggal lahir", limit: 10 },
  { key: "relationship_status", label: "Status hubungan", limit: 120 },
  { key: "profile_hp", label: "Nomor HP", limit: 60 },
  { key: "alamat_rumah", label: "Alamat pribadi", limit: 1200 },
  { key: "agama", label: "Agama", limit: 120 },
  { key: "gereja", label: "Gereja", limit: 240 },
  { key: "pelayanan", label: "Pelayanan", limit: 1000 },
  { key: "alat_musik", label: "Alat musik", limit: 240 },
] as const;

type Key = typeof fields[number]["key"];
type Profile = Record<Key, string | null> & {
  id: string; foto_profile: string | null; profile_email: string | null;
  member_code: number | null; va_account: string | null;
};
const editable = fields.map(field => field.key);
const allowed = new Set<string>([...editable, "photo", "remove_photo", "revision"]);
const projection = editable.map(column => "p." + column).join(", ");

async function readProfile(db: Db, accountId: string, lock: boolean) {
  const { rows } = await db.query<Profile>(`
    SELECT p.id, ${projection}, p.foto_profile, p.profile_email, p.member_code, p.va_account
    FROM auth_account a JOIN profile p ON p.id=a.profile_id
    WHERE a.id=$1 AND a.active AND NOT a.must_change_password
    ${lock ? "FOR UPDATE OF a, p" : ""}`, [accountId]);
  return rows[0] ?? null;
}

export function ownProfile(accountId: string) {
  return readProfile(pool, accountId, false);
}

export function profileRevision(profile: Profile) {
  return createHash("sha256").update(JSON.stringify([
    profile.id, ...editable.map(key => profile[key]), profile.foto_profile,
  ])).digest("hex");
}

async function uploadedPhoto(file: File) {
  ensure(file.size <= 5 * 1024 * 1024, "Ukuran foto maksimal 5 MiB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const raster = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
    (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP");
  ensure(raster, "Pilih foto JPG, PNG atau WebP.");
  try {
    const photo = await sharp(bytes, { limitInputPixels: 40_000_000 })
      .rotate().resize(512, 512, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 }).toBuffer();
    return "data:image/webp;base64," + photo.toString("base64");
  } catch {
    throw new BusinessError("Foto tidak dapat dibaca. Gunakan JPG, PNG atau WebP hingga 40 megapiksel.");
  }
}

export async function updateOwnProfile(accountId: string, form: FormData) {
  for (const key of form.keys()) ensure(allowed.has(key), "Formulir memuat kolom yang tidak dapat diubah.");
  const values = fields.map(({ key, label, limit }) => {
    const raw = form.get(key);
    ensure(typeof raw === "string" && form.getAll(key).length === 1, "Formulir profil belum lengkap.");
    const value = raw.trim();
    ensure(!value.includes("\u0000"), label + " tidak valid.");
    ensure(key !== "full_name" || value, "Nama lengkap wajib diisi.");
    if (key === "birthday" && value) {
      const date = new Date(value + "T00:00:00.000Z");
      ensure(/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.valueOf()) &&
        date.toISOString().slice(0, 10) === value && value >= "0001-01-01", "Tanggal lahir tidak valid.");
    }
    return { key, label, limit, value: value || null };
  });
  const file = form.get("photo");
  ensure(file === null || typeof file !== "string", "Pilih berkas foto.");
  const remove = form.has("remove_photo");
  ensure(!(remove && file?.size), "Pilih hapus foto atau unggah penggantinya.");
  const photo = file?.size ? await uploadedPhoto(file) : remove ? null : undefined;
  return transaction(async db => {
    const current = await readProfile(db, accountId, true);
    ensure(current, "Profil belum tertaut atau sesi perlu diperbarui.");
    ensure(form.get("revision") === profileRevision(current),
      "Profil sudah berubah. Muat ulang halaman sebelum menyunting kembali.");
    for (const { key, value, label, limit } of values) {
      // Permit an unchanged longer value previously imported from Xano.
      ensure(value === current[key]?.trim() || (value?.length ?? 0) <= limit, label + " terlalu panjang.");
    }
    const changes = values.map(({ key }, i) => key + "=$" + (i + 1));
    await db.query(`UPDATE profile SET ${changes.join(", ")}, foto_profile=$${values.length + 1}
      WHERE id=$${values.length + 2}`, [...values.map(v => v.value), photo === undefined ? current.foto_profile : photo, current.id]);
    const name = values.find(v => v.key === "full_name")!.value;
    await db.query("UPDATE auth_account SET name=$1 WHERE id=$2", [name, accountId]);
  });
}
