"use server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { applicationOwner, ownsApplication, registrationHome } from "@/lib/sk-household";
import { sameChildren } from "@/lib/sk-children";
import { and, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "../../../../db";
import { group } from "../../../../db/schema";
import { daftarUlang } from "../../../../db/schema-admin";
import { CHILD_FIELDS, MAX_ANAK, PERSON_FIELDS, prefillDU, type DUChild, type DUData, type DUPerson } from "../../../../lib/daftar-ulang";
import { selectsMultipleKtb } from "../../../../lib/ktb-membership";
import { isRegistrationTypeAllowed, listRegistrationGroups, readGroupIds } from "../../../../lib/sk-groups";

import type { DUFormState } from "./group-form";

export async function kirimDU(_previous: DUFormState, fd: FormData): Promise<DUFormState> {
  const text = (key: string) => String(fd.get(key) ?? "").trim().slice(0, 500);
  const token = text("token");
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token)) return { error: "Tautan daftar ulang tidak tersedia." };
  let member = false;
  const result = await db.transaction(async (tx): Promise<DUFormState | null> => {
    const [du] = await tx.select().from(daftarUlang).where(eq(daftarUlang.token, token)).for("update");
    if (!du) return { error: "Tautan daftar ulang tidak tersedia." };
    const link = await applicationOwner(tx, du.registrationSKID);
    if (link && (link.status !== "diterima" || !await ownsApplication(tx, await getCurrentUser(), link))) {
      return { error: "Hanya pengaju yang dapat melanjutkan daftar ulang melalui portal Member." };
    }
    member = !!link;
    if (du.status === "aktif") return { error: "Daftar ulang keluarga sudah aktif.", reload: true };
    if (text("filledAt") !== (du.filledAt?.toISOString() ?? "")) {
      return { error: "Formulir sudah diperbarui dari halaman lain. Buka isian terbaru sebelum mengirim kembali.", reload: true };
    }
    const initial = (du.data ?? await prefillDU(du.registrationSKID, tx)) as Partial<DUData>;
    function readFields<Key extends string>(prefix: string, fields: [Key, string, string][]) {
      return Object.fromEntries(fields.map(([key]) => [key, text(prefix + "." + key)])) as Record<Key, string>;
    }
    const parentData = (prefix: string, person?: DUPerson) => {
      if (member && person) return person;
      if (!person?.fullName) return { fullName: "", firstName: "", lastName: "", hp: "", email: "", birthDate: "",
        religion: "", pelayanan: "", alatMusik: "" };
      return readFields(prefix, PERSON_FIELDS);
    };
    const suami = parentData("s", initial.suami), istri = parentData("i", initial.istri);
    const anak: DUChild[] = (initial.anak ?? []).slice(0, MAX_ANAK).map((_, index) => readFields("a" + index, CHILD_FIELDS));
    const errors: Record<string, string> = {};
    const requested = new Map<string, string[]>();
    function readSelection(prefix: string, person: DUPerson | DUChild, mustHaveName: boolean) {
      const ids = fd.getAll(prefix + ".groupIds");
      if (!person.fullName) {
        if (mustHaveName || ids.length) errors[prefix + ".fullName"] = "Isi nama lengkap untuk orang ini.";
        return;
      }
      const selected = readGroupIds(ids);
      if (!selected) errors[prefix + ".groupIds"] = "Pilih setidaknya satu grup aktif untuk orang ini.";
      else {
        person.groupIds = selected;
        requested.set(prefix + ".groupIds", selected);
      }
    }
    if (link) {
      const registered = (await prefillDU(du.registrationSKID, tx)).anak;
      if (!sameChildren(registered, anak)) return { error: "Data anak berbeda dari pendaftaran. Buka kembali formulir atau hubungi BPE.", reload: true };
    } else {
      if (initial.suami?.fullName) readSelection("s", suami, true);
      if (initial.istri?.fullName) readSelection("i", istri, true);
    }
    anak.forEach((child, index) => readSelection("a" + index, child, true));
    const targetIds = [...new Set([...requested.values()].flat())];
    if (targetIds.length) {
      const rows = await tx.select({ id: group.id, typeId: group.groupTypeID }).from(group)
        .where(and(inArray(group.id, targetIds), eq(group.isActive, true))).for("share");
      const types = new Map(rows.map(row => [row.id, row.typeId]));
      for (const [key, ids] of requested) {
        const audience = key.startsWith("a") ? "child" : "parent";
        if (ids.some(id => !isRegistrationTypeAllowed(audience, types.get(id)))) {
          errors[key] = "Pilihan grup berubah atau tidak tersedia untuk biodata ini. Pilih kembali dari grup yang ditampilkan.";
        } else if (selectsMultipleKtb(ids, types)) {
          errors[key] = "Pilih satu KTB Kelompok untuk orang ini. Grup dari tipe lain tetap dapat dipilih.";
        }
      }
    }
    if (Object.keys(errors).length) return { error: "Periksa isian yang ditandai sebelum mengirim.", errors };
    const data: DUData = {
      address: member ? initial.address ?? "" : text("address"),
      marriageDate: member ? initial.marriageDate ?? "" : text("marriageDate"),
      gereja: member ? initial.gereja ?? "" : text("gereja"), suami, istri, anak,
    };
    const filledAt = new Date(Math.max(Date.now(), (du.filledAt?.getTime() ?? 0) + 1));
    await tx.update(daftarUlang).set({ data, isFill: true, status: "terisi", filledAt }).where(eq(daftarUlang.id, du.id));
    return null;
  });
  if (result) {
    // Only echo the fields this form owns. The draft belongs to this response and is never persisted.
    const values: Record<string, string> = {};
    const selections: Record<string, string[]> = {};
    for (const key of ["address", "marriageDate", "gereja"]) values[key] = text(key);
    const prefixes = ["s", "i", ...Array.from({ length: MAX_ANAK }, (_, i) => "a" + i)];
    for (const prefix of prefixes) {
      const fields = prefix.startsWith("a") ? CHILD_FIELDS : PERSON_FIELDS;
      for (const [key] of fields) values[prefix + "." + key] = text(prefix + "." + key);
      selections[prefix] = readGroupIds(fd.getAll(prefix + ".groupIds")) ?? [];
    }
    return {
      ...result, draft: { values, selections, id: crypto.randomUUID() },
      groups: result.errors ? await listRegistrationGroups() : undefined,
    };
  }
  if (member) revalidatePath(registrationHome);
  redirect(member ? registrationHome : "/terima-kasih");
}
