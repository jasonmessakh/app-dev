"use server";
import { db } from "../../../db";
import { visiMisi } from "../../../db/schema";
import { loadForm, saveResponse } from "../../../lib/forms-db";
import { parseForm, str, tel, type FormState } from "../../../lib/form-parse";

export async function submitVisiMisi(_: FormState, fd: FormData): Promise<FormState> {
  const { def, versionId } = await loadForm("visi-misi");
  const { values: v, errors, ok } = parseForm(def, fd);
  if (!ok) return { ok: false, error: "Ada isian yang belum benar.", fieldErrors: errors };

  try {
    await db.transaction(async (tx) => {
      const [row] = await tx.insert(visiMisi).values({
        alamatLengkap: str(v.alamatLengkap)!, namaAyah: str(v.namaAyah)!, waAyah: tel(v.waAyah)!, emailAyah: str(v.emailAyah)!,
        tglLahirAyah: str(v.tglLahirAyah)!, namaIbu: str(v.namaIbu)!, waIbu: tel(v.waIbu)!, emailIbu: str(v.emailIbu)!,
        tglLahirIbu: str(v.tglLahirIbu)!, tglAnniversary: str(v.tglAnniversary)!, pilihSKID: str(v.pilihSKID),
        namaAnak: str(v.namaAnak)!, tglLahirAnak: str(v.tglLahirAnak)!, kelasAnak: str(v.kelasAnak), sekolahAnak: str(v.sekolahAnak),
        namaKakak1: str(v.namaKakak1), tglLahirKakak1: str(v.tglLahirKakak1), kelasKakak1: str(v.kelasKakak1), sekolahKakak1: str(v.sekolahKakak1),
        namaKakak2: str(v.namaKakak2), tglLahirKakak2: str(v.tglLahirKakak2), kelasKakak2: str(v.kelasKakak2), sekolahKakak2: str(v.sekolahKakak2),
        jadwalVisiMisiID: str(v.jadwalVisiMisiID), riwayatVisiMisiBPE: str(v.riwayatVisiMisiBPE),
        alasan: str(v.alasan)!, pertanyaan: str(v.pertanyaan), anggotaJemaat: str(v.anggotaJemaat), beribadahDi: str(v.beribadahDi),
      }).returning({ id: visiMisi.id });
      await saveResponse(tx, { formCode: "visi-misi", versionId, def, subjectType: "visi_misi", subjectId: row.id, values: v });
    });
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Gagal menyimpan. Silakan coba lagi." };
  }
  return { ok: true, successPath: "/terima-kasih?f=visi-misi" };
}
