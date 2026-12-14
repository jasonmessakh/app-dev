import { link, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

async function main() {
  const args = process.argv.slice(2);
  const slug = args[0];
  if (args.length !== 1 || slug.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Gunakan satu nama modul, misalnya: node scripts/scaffold-module.mjs rekap-pegawai");
  }

  const template = await readFile(new URL("../templates/module.md", import.meta.url), "utf8");
  const directory = fileURLToPath(new URL("../docs/modules/", import.meta.url));
  await mkdir(directory, { recursive: true });
  const destination = path.join(directory, slug + ".md");
  const temporary = path.join(directory, ".scaffold-" + randomUUID());
  try {
    const content = template.replaceAll("{{module}}", slug).replaceAll("](../docs/", "](../");
    await writeFile(temporary, content, { flag: "wx" });
    await link(temporary, destination);
  } finally {
    await rm(temporary, { force: true });
  }
  console.log("Draf tersimpan di docs/modules/" + slug + ".md");
  console.log("Isi panduan, tautkan dari PETA_MODUL_EUNIKE.md, dan daftarkan path implementasi di scripts/module-docs.json saat tersedia.");
}

main().catch((error) => {
  console.error(error.code === "EEXIST" ? "Berkas modul sudah ada. Gunakan dokumen tersebut." : error.message);
  process.exitCode = 1;
});
