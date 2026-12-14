import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const folder = new URL("../docs/dokumentasi-yayasan/", import.meta.url);
const sources = [
  "01_Spesifikasi_Kebutuhan.docx",
  "02_Arsitektur_dan_Integrasi.docx",
  "04_Panduan_Pengguna_dan_SOP.docx",
  "05_Runbook_Docker.docx",
  "07_Berita_Acara_Serah_Terima.docx",
];
const pdf = "Dokumentasi_Eunike_SuperApp_2027.pdf";

function verifyFiles(files, hashes) {
  for (const name of files) {
    const bytes = readFileSync(new URL(name, folder));
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digest !== hashes?.[name]) {
      throw new Error(`Isi ${name} berbeda dari catatan saat PDF diterbitkan.`);
    }
  }
}

try {
  const manifest = JSON.parse(readFileSync(new URL("pdf-sources.json", folder), "utf8"));
  verifyFiles(sources, manifest.sources);
  verifyFiles([pdf], manifest.output);
  console.log("Buku PDF yayasan cocok dengan kelima dokumen Word sumber.");
} catch (error) {
  console.error(error.message);
  console.error("Terbitkan ulang PDF mengikuti docs/dokumentasi-yayasan/README.md.");
  process.exitCode = 1;
}
