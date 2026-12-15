"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { activePeriod, familyForm, householdMode, memberDefaults, memberHousehold, parentMode, previousApplication, registrationHome } from "@/lib/sk-household";
import { db } from "../../../db";
import { visiMisi } from "../../../db/schema";
import { loadForm, saveResponse } from "../../../lib/forms-db";
import { parseForm, str, tel, type FormState } from "../../../lib/form-parse";

export async function submitVisiMisi(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const period = String(fd.get("periodMember") ?? "");
  const household = period ? await memberHousehold(db, user) : null;
  if ((period && !household) || (user && !period)) return { ok: false, error: "Buka Pendaftaran Anak di portal Member untuk melanjutkan." };
  const { def: fullForm, versionId } = await loadForm("visi-misi");
  const mode = household ? householdMode(household) : parentMode(fd.get("orang"));
  const def = familyForm(fullForm, mode, Boolean(household));
  if (household) {
    for (const [field, value] of Object.entries(memberDefaults(household))) {
      if (field.startsWith("nama") && value) fd.set(field, value);
    }
  }
  const { values: v, errors, ok } = parseForm(def, fd);
  if (!ok) return { ok: false, error: "Ada isian yang belum benar.", fieldErrors: errors };

  try {
    const error = await db.transaction(async (tx) => {
      if (household) {
        const verified = await memberHousehold(tx, user);
        if (verified?.id !== household.id) return "Periksa kembali data keluarga Anda bersama admin.";
        const current = await activePeriod(tx, period);
        if (!current) return "Periode pendaftaran ini sudah ditutup.";
        if (await previousApplication(tx, household.id, current)) {
          return "Keluarga Anda sudah mengajukan pendaftaran pada periode ini. Kembali ke Pendaftaran Anak untuk melihat prosesnya.";
        }
      }
      const [row] = await tx.insert(visiMisi).values({
        familyId: household?.id, ownerProfileId: household ? user!.profileId : null, periodId: household ? period : null,
        alamatLengkap: str(v.alamatLengkap)!, namaAyah: str(v.namaAyah) ?? "", waAyah: tel(v.waAyah) ?? "", emailAyah: str(v.emailAyah) ?? "",
        tglLahirAyah: str(v.tglLahirAyah), namaIbu: str(v.namaIbu) ?? "", waIbu: tel(v.waIbu) ?? "", emailIbu: str(v.emailIbu) ?? "",
        tglLahirIbu: str(v.tglLahirIbu), tglAnniversary: str(v.tglAnniversary), pilihSKID: str(v.pilihSKID),
        namaAnak: str(v.namaAnak)!, tglLahirAnak: str(v.tglLahirAnak)!, kelasAnak: str(v.kelasAnak), sekolahAnak: str(v.sekolahAnak),
        namaKakak1: str(v.namaKakak1), tglLahirKakak1: str(v.tglLahirKakak1), kelasKakak1: str(v.kelasKakak1), sekolahKakak1: str(v.sekolahKakak1),
        namaKakak2: str(v.namaKakak2), tglLahirKakak2: str(v.tglLahirKakak2), kelasKakak2: str(v.kelasKakak2), sekolahKakak2: str(v.sekolahKakak2),
        jadwalVisiMisiID: str(v.jadwalVisiMisiID), riwayatVisiMisiBPE: str(v.riwayatVisiMisiBPE),
        alasan: str(v.alasan)!, pertanyaan: str(v.pertanyaan), anggotaJemaat: str(v.anggotaJemaat), beribadahDi: str(v.beribadahDi),
      }).onConflictDoNothing({ target: [visiMisi.familyId, visiMisi.periodId] }).returning({ id: visiMisi.id });
      if (!row) return "Keluarga Anda sudah mengajukan pendaftaran pada periode ini. Kembali ke Pendaftaran Anak untuk melihat prosesnya.";
      await saveResponse(tx, { formCode: "visi-misi", versionId, def, subjectType: "visi_misi", subjectId: row.id, values: v });
    });
    if (error) return { ok: false, error };
  } catch {
    return { ok: false, error: "Gagal menyimpan. Silakan coba lagi." };
  }
  if (household) {
    revalidatePath(registrationHome);
    redirect(registrationHome);
  }
  return { ok: true, successPath: "/terima-kasih?f=visi-misi" };
}
