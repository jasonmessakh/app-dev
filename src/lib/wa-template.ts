const suffix = "\n{{tautan}}\n\nTuhan memberkati, Tim BPE Yayasan Eunike";

export const waActions = {
  pendaftaran: {
    label: "Undangan pendaftaran setelah Visi Misi",
    body: "Shalom Bapak/Ibu {{nama}}, terima kasih sudah mengikuti Visi Misi BIK Sahabat Kristus. Untuk melanjutkan, mohon isi form pendaftaran berikut:" + suffix,
  },
  individu: {
    label: "Form individu orang tua",
    body: "Shalom {{nama}}, pendaftaran BIK Sahabat Kristus Bapak/Ibu sudah kami terima. Mohon lengkapi form pribadi Anda melalui link berikut (khusus untuk Anda):" + suffix,
  },
  referensi: {
    label: "Form rekomendasi referensi",
    body: "Shalom {{nama}}, pasangan {{pasangan}} mencantumkan Bapak/Ibu sebagai referensi pendaftaran BIK Sahabat Kristus. Mohon kesediaannya mengisi form rekomendasi berikut:" + suffix,
  },
  daftar_ulang: {
    label: "Form daftar ulang keluarga",
    body: "Shalom {{nama}}, selamat! Keluarga Bapak/Ibu diterima di BIK Sahabat Kristus. Mohon lengkapi daftar ulang melalui link berikut (cukup diisi salah satu, Ayah atau Ibu):" + suffix,
  },
};

export type WaAction = keyof typeof waActions;
export type WaFields = { nama: string; tautan: string; pasangan?: string };
export const isWaAction = (value: string): value is WaAction => Object.hasOwn(waActions, value);

export function templateFields(action: WaAction) {
  return action === "referensi" ? ["nama", "pasangan", "tautan"] : ["nama", "tautan"];
}

export function validateTemplate(action: WaAction, body: string) {
  if (body.length > 2400) return "Pesan maksimal 2.400 karakter.";
  if (!body.includes("{{tautan}}")) return "Sisipkan {{tautan}} agar penerima memperoleh formulir.";
  const fields = templateFields(action);
  const remaining = body.replace(/\{\{(\w+)\}\}/g, (part, field: string) => fields.includes(field) ? "" : part);
  if (/[{}]/.test(remaining)) return "Gunakan isian dinamis yang tersedia untuk tindakan ini.";
  return "";
}

export function renderTemplate(body: string, fields: WaFields) {
  return body.replace(/\{\{(nama|tautan|pasangan)\}\}/g, (_, field: keyof WaFields) => fields[field] ?? "");
}
