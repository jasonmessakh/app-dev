import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const checker = new URL("../../scripts/check-module-docs.mjs", import.meta.url).href;
const calendar = "docs/modules/kalender.md";
const activationLink = "[Aktivasi](docs/modules/aktivasi.md)";
const moduleMap = "[Kalender](" + calendar + ")\n" + activationLink;
const source = "src/calendar/events.ts";

function put(directory, file, content) {
  const destination = path.join(directory, file);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, content);
}

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), "eunike-docs-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const base = path.join(root, "sebelum");
  const current = path.join(root, "sesudah");
  put(base, "package.json", "{}");
  put(base, source, "export const days = 1;");
  put(base, calendar, "Kalender pribadi");
  put(base, "docs/calendar.md", "Kontrak waktu");
  put(base, "docs/modules/aktivasi.md", "Aktivasi");
  put(base, "PETA_MODUL_EUNIKE.md", moduleMap);
  put(base, "scripts/module-docs.json", JSON.stringify({ [calendar]: ["src/calendar/"] }));
  cpSync(base, current, { recursive: true });
  function check(args = ["--base-dir", base], files = [source]) {
    const program = `import { checkModuleDocs } from ${JSON.stringify(checker)}; console.log(JSON.stringify(checkModuleDocs(${JSON.stringify(files)}, process.argv.slice(1))));`;
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", program, "--", ...args],
      { cwd: current, encoding: "utf8" });
    assert.equal(child.status, 0, child.stderr);
    return JSON.parse(child.stdout);
  }
  return { base, current, check };
}

test("sumber kalender memerlukan panduan pemilik serta kontrak, walau panduan modul lain berubah", t => {
  const { current, check } = fixture(t);
  put(current, source, "export const days = 30;");
  put(current, "docs/modules/aktivasi.md", "Aktivasi baru");
  assert.ok(check().some(issue => issue.includes(calendar)));
  put(current, calendar, "Kalender 30 hari");
  assert.ok(check().some(issue => issue.includes("docs/calendar.md")));
  put(current, "docs/calendar.md", "Rentang 30 hari");
  assert.deepEqual(check(), []);
});

test("sumber baru perlu pemilik dan tautan modul baru perlu tujuan yang tepat", t => {
  const { current, check } = fixture(t);
  const file = "src/kelas/sesi.ts";
  const doc = "docs/modules/kelas.md";
  const files = [source, file];
  put(current, file, "export const name = 'Kelas';");
  assert.ok(check([], files).some(issue => issue.includes(file)));
  put(current, doc, "Kelas tersedia");
  put(current, "scripts/module-docs.json", JSON.stringify({ [calendar]: ["src/calendar/"], [doc]: ["src/kelas/"] }));
  put(current, "PETA_MODUL_EUNIKE.md", "Peta diperbarui");
  assert.ok(check(undefined, files).some(issue => issue.includes("PETA_MODUL")));
  put(current, "PETA_MODUL_EUNIKE.md", moduleMap + "\n[Kelas](" + doc + ")");
  assert.deepEqual(check(undefined, files), []);
});

test("pemeriksaan mandiri mendeteksi tautan panduan lama yang hilang dari peta", t => {
  const { current, check } = fixture(t);
  put(current, "PETA_MODUL_EUNIKE.md", activationLink + "\n`[contoh](" + calendar + ")`");
  assert.deepEqual(check([]), ["Tambahkan tautan " + calendar + " ke PETA_MODUL_EUNIKE.md."]);
  put(current, "PETA_MODUL_EUNIKE.md", activationLink + "\n[Alur](./" + calendar + "#alur)");
  assert.deepEqual(check([]), []);
});

test("perbandingan Git juga mendeteksi penambahan yang belum dilacak dan penghapusan", t => {
  const { current, check } = fixture(t);
  const git = args => execFileSync("git", args, { cwd: current, stdio: "ignore" });
  git(["init", "-q"]);
  git(["add", "."]);
  git(["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "basis"]);
  const file = "src/calendar/baru.ts";
  put(current, file, "export const baru = true;");
  assert.ok(check(["--base", "HEAD"], [source, file]).some(issue => issue.includes(calendar)));
  rmSync(path.join(current, file));
  rmSync(path.join(current, source));
  put(current, "scripts/module-docs.json", "{}");
  assert.ok(check(["--base", "HEAD"], []).some(issue => issue.includes(calendar)));
});

test("rilis ZIP memeriksa panduan lama ketika kode dan pemetaannya dihapus bersamaan", t => {
  const { current, check } = fixture(t);
  rmSync(path.join(current, source));
  put(current, "scripts/module-docs.json", "{}");
  put(current, "docs/calendar.md", "Sumber jadwal dipensiunkan");
  assert.ok(check(undefined, []).some(issue => issue.includes(calendar)));
  rmSync(path.join(current, calendar));
  put(current, "PETA_MODUL_EUNIKE.md", activationLink + "\nKalender telah dipensiunkan");
  assert.ok(check(undefined, []).some(issue => issue.includes(calendar)));
  put(current, "CHANGELOG.md", "Penghentian kalender");
  assert.deepEqual(check(undefined, []), []);
});
