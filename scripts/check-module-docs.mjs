import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const runtimeFile = /^src\/.*\.(?:[cm]?[jt]sx?|css)$/;
const registry = "scripts/module-docs.json";
const watchedDirs = ["src", "docs", "drizzle", "scripts", "tools", "templates", ".agents", "tests", "public"];
const watchedFiles = ["AGENTS.md", "README.md", "CHANGELOG.md", "PETA_MODUL_EUNIKE.md",
  "Dockerfile", "docker-compose.yml", "docker-compose.lab.yml", "package.json", "package-lock.json", "next.config.ts", "drizzle.config.ts"];

function inventory(root) {
  const files = new Set(watchedFiles.filter(file => existsSync(path.join(root, file))));
  function visit(dir) {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const file = dir + "/" + entry.name;
      if (entry.isDirectory()) visit(file);
      else if (entry.isFile()) files.add(file);
    }
  }
  for (const dir of watchedDirs) if (existsSync(path.join(root, dir))) visit(dir);
  return files;
}

function directoryChanges(previous) {
  const base = realpathSync(previous);
  if (base === realpathSync(".") || !existsSync(path.join(base, "src")) || !existsSync(path.join(base, "package.json"))) {
    throw new Error("--base-dir membutuhkan root proyek dari salinan rilis sebelumnya.");
  }
  const before = inventory(base);
  const after = inventory(".");
  const changed = new Set();
  const added = new Set();
  for (const file of new Set([...before, ...after])) {
    if (!before.has(file)) added.add(file);
    if (!before.has(file) || !after.has(file) || !readFileSync(file).equals(readFileSync(path.join(base, file)))) changed.add(file);
  }
  const priorRegistry = path.join(base, registry);
  const priorMappings = existsSync(priorRegistry) ? JSON.parse(readFileSync(priorRegistry, "utf8")) : {};
  return { changed, added, priorMappings };
}

function gitChanges(ref) {
  const git = args => execFileSync("git", args, { encoding: "utf8" }).split("\0").filter(Boolean);
  const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"]);
  const diff = flags => git(["diff", "--relative", "--no-renames", "--name-only", "-z", ...flags, ref, "--", "."]);
  const changed = new Set([...diff([]), ...untracked]);
  const added = new Set([...diff(["--diff-filter=A"]), ...untracked]);
  const hadRegistry = git(["ls-tree", "--name-only", "-z", ref, "--", registry]).length > 0;
  const priorMappings = hadRegistry
    ? JSON.parse(execFileSync("git", ["show", ref + ":./" + registry], { encoding: "utf8" }))
    : {};
  return { changed, added, priorMappings };
}

function documentOwner(registration) {
  const mappings = Object.entries(registration).flatMap(([doc, paths]) => paths.map(prefix => ({ doc, prefix })))
    .sort((a, b) => b.prefix.length - a.prefix.length);
  return file => mappings.find(({ prefix }) => prefix.endsWith("/") ? file.startsWith(prefix) : file === prefix)?.doc;
}

function checkModuleMap() {
  const mapFile = "PETA_MODUL_EUNIKE.md";
  if (!existsSync(mapFile)) return ["Peta modul belum tersedia: " + mapFile];
  const prose = readFileSync(mapFile, "utf8")
    .replace(/^`{3,}[^\n]*\n[\s\S]*?^`{3,}[^\n]*/gm, "")
    .replace(/`[^`\n]*`/g, "");
  const linked = new Set();
  for (const link of prose.matchAll(/\]\(<?(?:\.\/)?(docs\/modules\/[^\s#)<>]+\.md)(?:#[^\s)<>]*)?>?\)/g)) {
    linked.add(link[1]);
  }
  const issues = [];
  for (const entry of readdirSync("docs/modules", { withFileTypes: true })) {
    const file = "docs/modules/" + entry.name;
    if (entry.isFile() && file.endsWith(".md") && !linked.has(file)) {
      issues.push("Tambahkan tautan " + file + " ke " + mapFile + ".");
    }
  }
  return issues;
}

export function checkModuleDocs(sourceFiles, args = process.argv.slice(2)) {
  const { values } = parseArgs({ args, options: {
    base: { type: "string" }, "base-dir": { type: "string" }, write: { type: "boolean" },
  } });
  const issues = checkModuleMap();
  const registration = JSON.parse(readFileSync(registry, "utf8"));
  const owner = documentOwner(registration);
  for (const doc of Object.keys(registration)) {
    if (!existsSync(doc)) issues.push("Dokumen pemilik belum tersedia: " + doc);
  }
  for (const file of sourceFiles.filter(file => runtimeFile.test(file))) {
    if (!owner(file)) issues.push("Daftarkan pemilik " + file + " di " + registry);
  }

  const ref = values.base;
  const dir = values["base-dir"];
  if (ref?.startsWith("-")) throw new Error("Gunakan nama atau SHA revisi Git sebagai basis.");
  if (ref && dir) throw new Error("Pilih salah satu basis perbandingan: --base atau --base-dir.");
  if (!ref && !dir) return issues;
  const { changed, added, priorMappings } = dir ? directoryChanges(dir) : gitChanges(ref);
  const files = [...changed];
  const updated = doc => changed.has(doc) && existsSync(doc);
  const priorOwner = documentOwner(priorMappings);
  const required = new Set();
  for (const file of files.filter(file => runtimeFile.test(file))) {
    if (!added.has(file) && priorOwner(file)) required.add(priorOwner(file));
    if (owner(file)) required.add(owner(file));
  }
  for (const doc of required) {
    const retired = changed.has(doc) && !existsSync(doc) && updated("PETA_MODUL_EUNIKE.md") && updated("CHANGELOG.md");
    if (!updated(doc) && !retired) issues.push("Perubahan sumber memerlukan pembaruan pada " + doc);
  }
  if (changed.has("src/calendar/events.ts") && !updated("docs/calendar.md")) {
    issues.push("Perubahan sumber kalender memerlukan pembaruan kontrak docs/calendar.md.");
  }

  const rules = [
    [/^(drizzle\/|src\/db\/schema[^/]*\.ts$)/, "docs/database/"],
    [/\/(?:route|actions)\.tsx?$|^src\/hr\/actions\//, "docs/api/"],
    [/^(src\/lib\/(auth|password|portal-roles)\.ts|src\/hr\/auth\.ts|src\/db\/interviewer-access\.ts|src\/middleware\.ts)$/, "docs/security/"],
    [/^src\/(app|components|hr\/components)\/.*\.(tsx|css)$/, "docs/ui-ux/"],
    [/^(?:Dockerfile|docker-compose(?:\.lab)?\.yml)$/, "docs/operations/"],
    [/^scripts\/(?:check-(?:module-docs|docs|api-docs|foundation-pdf)\.mjs|scaffold-module\.mjs)$|^templates\/module\.md$|^tools\/build_foundation_pdf\.py$/, "docs/development/"],
    [/^public\/(?:brand\/|icons\/|sw\.js$|manifest\.webmanifest$|offline\.html$)/, "docs/ui-ux/"],
  ];
  for (const [trigger, directory] of rules) {
    const source = files.find(file => trigger.test(file));
    if (source && !files.some(file => file.startsWith(directory) && updated(file))) {
      issues.push("Perubahan " + source + " memerlukan pembaruan di " + directory);
    }
  }
  return issues;
}
