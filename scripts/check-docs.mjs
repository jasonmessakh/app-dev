import { checkModuleDocs } from "./check-module-docs.mjs";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const read = (file) => readFileSync(file, "utf8");
const issues = [];
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)
    .flatMap(entry => entry.isDirectory() ? walk(dir + "/" + entry.name) : [dir + "/" + entry.name]);
}
const code = walk("src").filter(file => /\.[cm]?[jt]sx?$/.test(file));
const generated = "docs/reference/code-index.md";
const lines = [
  "# Indeks kode aktif", "",
  "Dihasilkan oleh `npm run docs:generate`. Kolom terakhir menunjuk impor statis lokal dan impor dinamis dengan argumen string literal. Impor paket, kueri SQL serta pemanggilan melalui data konfigurasi berada di luar cakupan.", "",
  "| Berkas | Entri Next.js | Impor proyek |", "|---|---|---|",
];
for (const file of code) {
  let route = "";
  if (/\/(page|route)\.tsx?$/.test(file) && file.startsWith("src/app/")) {
    const parts = file.split("/").slice(2, -1).filter(p => !p.startsWith("("));
    route = "`/" + parts.join("/") + "`";
  }
  const local = new Set();
  for (const match of read(file).matchAll(/\b(?:from\s*|import\s*\(\s*|import\s*)(["'])([^"'\n]+)\1/g)) {
    const spec = match[2];
    if (!spec.startsWith(".") && !spec.startsWith("@/")) continue;
    const base = spec.startsWith("@/") ? "src/" + spec.slice(2) : path.posix.join(path.posix.dirname(file), spec);
    const dest = ["", ".ts", ".tsx", ".js", ".mjs", "/index.ts", "/index.tsx"]
      .map(suffix => base + suffix).find(candidate => existsSync(candidate) && statSync(candidate).isFile());
    if (dest) local.add(dest);
    else issues.push(`Impor tidak ditemukan: ${file} → ${spec}`);
  }
  const imports = [...local].sort().map(s => "`" + s + "`").join(", ");
  lines.push(`| \`${file}\` | ${route} | ${imports} |`);
}
const expected = lines.join("\n") + "\n";
if (process.argv.includes("--write")) writeFileSync(generated, expected);
if (!existsSync(generated) || read(generated) !== expected) issues.push("Indeks kode berbeda. Jalankan npm run docs:generate dan tinjau selisih.");

// Abaikan tautan contoh dalam fenced code dan code span. Path Markdown bisa memiliki tanda kurung.
const docs = ["README.md", "CHANGELOG.md", "AGENTS.md", "PETA_MODUL_EUNIKE.md", ...walk("templates"), ...walk("docs"), ...walk(".agents"), ...walk("src").filter(p => p.endsWith("AGENTS.md"))];
for (const file of docs.filter(p => p.endsWith(".md"))) {
  const prose = read(file).replace(/^`{3,}[^\n]*\n[\s\S]*?^`{3,}[^\n]*/gm, "").replace(/`[^`\n]*`/g, "");
  for (const match of prose.matchAll(/\]\((<[^>]+>|(?:[^()\s]|\([^()]*\))+?)\)/g)) {
    const url = match[1].replace(/^<|>$/g, "");
    if (/^(?:[\w+.-]+:|\/|#)/.test(url)) continue;
    let target;
    try { target = decodeURIComponent(url.split("#")[0]); } catch { issues.push(`URL tidak sah di ${file}`); continue; }
    if (!existsSync(path.resolve(path.dirname(file), target))) issues.push(`Tautan rusak: ${file} → ${target}`);
  }
}
const requiredSkills = [
  "analyze-project", "audit-security", "debug-application", "design-ui-ux", "develop-api",
  "develop-backend", "develop-frontend", "develop-module", "manage-database",
  "sync-documentation", "test-application", "verify-release",
];
for (const name of requiredSkills) {
  if (!existsSync(".agents/skills/" + name + "/SKILL.md")) issues.push("Skill wajib hilang: " + name);
}
for (const skill of walk(".agents/skills").filter(f => f.endsWith("/SKILL.md"))) {
  const name = path.basename(path.dirname(skill));
  const yaml = read(skill).split(/^---\s*$/m)[1] ?? "";
  if (!yaml.split("\n").includes("name: " + name) || !/^description: .+/m.test(yaml))
    issues.push(`Periksa name dan description di ${skill}`);
}

try {
  issues.push(...checkModuleDocs(walk("src")));
} catch (error) {
  issues.push(error.message);
}
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`OK • ${code.length} berkas kode • impor lokal, indeks, tautan relatif, dokumen pemilik dan metadata skill diperiksa.`);
}
