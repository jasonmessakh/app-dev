"use server";
import { registrationSteps } from "../../../forms/registration-steps";
import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { registrationSK, registrationSKChildren, registrationSKParents, registrationSKReference, setting, visiMisi } from "../../../db/schema";
import { loadForm, saveResponse } from "../../../lib/forms-db";
import { parseForm, str, tel, type FormState } from "../../../lib/form-parse";
import { saveUpload } from "../../../lib/storage";

const STATUS: Record<string, string> = {
  "lanjutkan proses pendaftaran": "diajukan",
  "menunda pendaftaran": "ditunda",
  "tidak lanjut pendaftaran": "tidak_lanjut",
};

export async function submitPendaftaran(_: FormState, fd: FormData): Promise<FormState> {
  const { def: fullForm, versionId } = await loadForm("pendaftaran");
  const decision = String(fd.get("keputusan") ?? "");
  if (!Object.hasOwn(STATUS, decision)) return { ok: false, fieldErrors: { keputusan: "Pilih keputusan pendaftaran." } };
  const def = registrationSteps(fullForm, decision);
  const { values: v, errors, ok } = parseForm(def, fd);
  if (!ok) return { ok: false, error: "Ada isian yang belum benar.", fieldErrors: errors };

  const status = STATUS[v.keputusan as string] ?? "diajukan";
  const lanjut = status === "diajukan";
  const vmId = str(fd.get("vm")?.toString());

  let proof: string | null = null;
  try { if (v.paymentProof instanceof File) proof = await saveUpload(v.paymentProof, "bukti-bayar"); }
  catch (e) { return { ok: false, error: (e as Error).message, fieldErrors: { paymentProof: (e as Error).message } }; }

  try {
    await db.transaction(async (tx) => {
      // simpan label (bukan id) untuk pilihan dari setting, supaya data tetap terbaca walau setting diubah
      const label = async (id: unknown) => { const s = str(id); if (!s) return null;
        const [r] = await tx.select({ label: setting.label }).from(setting).where(eq(setting.id, s)); return r?.label ?? s; };

      const [reg] = await tx.insert(registrationSK).values({
        visiMisiID: vmId, periode: await label(v.periode), pilihSK: await label(v.pilihSK), visiMisi: await label(v.visiMisi),
        payment: str(v.payment), paymentProof: proof,
        fullNameHusband: str(v.fullNameHusband), hpHusband: tel(v.hpHusband), fullNameWife: str(v.fullNameWife), hpWife: tel(v.hpWife),
        marriageDate: str(v.marriageDate), address: str(v.address), address2: str(v.address2),
        husbandAddressWorkDailyActivities: str(v.husbandAddressWorkDailyActivities), wifeAddressWorkDailyActivities: str(v.wifeAddressWorkDailyActivities),
        fillFormIs: str(v.fillFormIs), knowSKfrom: str(v.knowSKfrom), hopes: str(v.hopes),
        difficultiesChallenges: str(v.difficultiesChallenges), notes: str(v.notes),
        isMember: (v.isMember as string)?.startsWith("Iya"), status,
      }).returning({ id: registrationSK.id });

      await saveResponse(tx, { formCode: "pendaftaran", versionId, def, subjectType: "registration_sk", subjectId: reg.id,
        values: { ...v, paymentProof: proof ?? undefined } });

      if (vmId) await tx.update(visiMisi).set({ status: lanjut ? "lanjut" : "stop", registrationSKID: reg.id }).where(eq(visiMisi.id, vmId));
      if (!lanjut) return; // menunda / tidak lanjut: berhenti di sini

      await tx.insert(registrationSKParents).values([
        { registrationSKID: reg.id, parentsRole: "suami", fullNameParents: str(v.fullNameHusband), hpParents: tel(v.hpHusband) },
        { registrationSKID: reg.id, parentsRole: "istri", fullNameParents: str(v.fullNameWife), hpParents: tel(v.hpWife) },
      ]);

      const children = [1, 2, 3, 4].filter((n) => str(v[`anak${n}Nama`])).map((n) => ({
        registrationSKID: reg.id, noChild: n, fullNameChild: str(v[`anak${n}Nama`]), birthday: str(v[`anak${n}Lahir`]),
        gender: str(v[`anak${n}Gender`]), isRegister: v[`anak${n}Daftar`] === "Ya",
      }));
      if (children.length) await tx.insert(registrationSKChildren).values(children);

      const refs = [1, 2, 3].filter((n) => str(v[`ref${n}Nama`])).map((n) => ({
        registrationSKID: reg.id, noReference: n, fullNameReference: str(v[`ref${n}Nama`]),
        hpReference: tel(v[`ref${n}Hp`]), emailReference: str(v[`ref${n}Email`]), relationshipReference: str(v[`ref${n}Hubungan`]),
      }));
      if (refs.length) await tx.insert(registrationSKReference).values(refs);
    });
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Gagal menyimpan. Silakan coba lagi." };
  }
  return { ok: true, successPath: `/terima-kasih?f=${lanjut ? "pendaftaran" : "selesai"}` };
}
