import { sql } from "drizzle-orm";
import { db } from "../db";
import { submittedPeriod, type Household } from "./sk-household";

export type ApplicationProgress = {
  vm: string | null; registration: string | null; period: string | null; label: string;
  owner: string | null; applicant: string | null; children: string[];
  status: string | null; du: string | null; interview: string | null;
  parentsPending: boolean; referencesPending: boolean;
};

// A family sees progress, never tokens, private responses, other families or the BPE recommendation.
export async function familyProgress(household: Household) {
  return db.execute<ApplicationProgress>(sql`
    SELECT v.id AS vm, r.id AS registration, coalesce(v.period_id::text, ${submittedPeriod}) AS period,
      coalesce(r.periode,s.label,'Periode sebelumnya') AS label,
      v.owner_profile_id AS owner, p.full_name AS applicant,
      CASE WHEN r.id IS NULL THEN ARRAY[v.nama_anak]
        ELSE ARRAY(SELECT k.full_name_child FROM registration_sk_children k
          WHERE k.registration_sk_id=r.id AND k.is_register ORDER BY k.no_child) END AS children,
      r.status, du.status AS du,
      (SELECT i.status FROM interview_schedule i WHERE i.registration_sk_id=r.id AND i.status<>'batal'
        ORDER BY i.scheduled_at DESC LIMIT 1) AS interview,
      EXISTS(SELECT 1 FROM registration_sk_parents a WHERE a.registration_sk_id=r.id AND NOT a.is_fill) AS "parentsPending",
      EXISTS(SELECT 1 FROM registration_sk_reference a WHERE a.registration_sk_id=r.id AND NOT a.is_fill) AS "referencesPending"
    FROM visi_misi v FULL JOIN registration_sk r ON r.visi_misi_id=v.id
    LEFT JOIN setting s ON s.id=v.period_id
    LEFT JOIN profile p ON p.id=v.owner_profile_id
    LEFT JOIN daftar_ulang du ON du.registration_sk_id=r.id
    WHERE v.family_id=${household.id} OR (v.family_id IS NULL AND du.family_id=${household.id} AND du.status='aktif')
    ORDER BY coalesce(r.created_at,v.created_at) DESC`);
}

export function progressStage(row: ApplicationProgress) {
  if (row.du === "aktif") return "Aktif";
  if (!row.registration) return "Visi Misi terkirim";
  if (row.status === "ditunda") return "Pendaftaran ditunda";
  if (row.status === "tidak_lanjut") return "Tidak dilanjutkan";
  if (row.status === "ditolak") return "Belum diterima";
  if (row.status === "diterima") {
    if (row.du === "terisi") return "Menunggu aktivasi BPE";
    return row.du ? "Daftar ulang dibuka" : "Diterima · menunggu daftar ulang";
  }
  if (row.interview === "selesai") return "Menunggu keputusan BPE";
  if (row.interview) return "Wawancara terjadwal";
  if (row.parentsPending || row.referencesPending) {
    return "Menunggu " + [row.parentsPending && "formulir individu", row.referencesPending && "referensi"].filter(Boolean).join(" dan ");
  }
  return "Menunggu jadwal wawancara";
}
