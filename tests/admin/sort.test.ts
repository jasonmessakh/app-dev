import assert from "node:assert/strict";
import test from "node:test";
import { readSort, sortHref, sortRows, withDefaultSort } from "../../src/lib/admin-sort";

test("tautan urut membalik arah dan menjaga filter serta urutan daftar lain", () => {
  const next = new URLSearchParams(sortHref({ q: "A & B", tag: ["b", "a"], page: "8", anak_sort: "nama", anak_dir: "asc", sort: "lahir" }, "nama", "anak"));
  assert.equal(next.get("anak_dir"), "desc");
  assert.equal(next.get("q"), "A & B");
  assert.deepEqual(next.getAll("tag"), ["b", "a"]);
  assert.equal(next.has("page"), false);
  assert.equal(next.get("sort"), "lahir");
  assert.deepEqual(readSort({ sort: ["nama", "lain"], dir: "invalid" }), { key: "", dir: "asc" });
});

test("urutan bawaan mengikuti hasil dan klik pertama membalik arah", () => {
  const query = { q: "Keluarga", sort: "unknown", dir: "desc", page: "2" };
  const directory = withDefaultSort(query, "name", ["name", "memberCount"]);
  assert.deepEqual(readSort(directory), { key: "name", dir: "asc" });
  const next = new URLSearchParams(sortHref(directory, "name"));
  assert.equal(next.get("q"), "Keluarga");
  assert.equal(next.get("dir"), "desc");
  assert.ok(!next.has("page"));

  const explicit = { member_sort: "memberCount", member_dir: "desc", sort: "other" };
  assert.equal(withDefaultSort(explicit, "name", ["name", "memberCount"], "member"), explicit);
  const scoped = withDefaultSort(explicit, "name", ["name"], "monthly");
  assert.deepEqual(readSort(scoped, "monthly"), { key: "name", dir: "asc" });
  assert.equal(scoped.sort, explicit.sort);
});

test("angka, tanggal, dan teks diurutkan menurut nilai dengan baris kosong terakhir", () => {
  const rows = [
    { name: "Kelas 12", n: 9, at: new Date("2025-12-31") },
    { name: "kelas 2", n: 111, at: new Date("2026-01-02") },
    { name: "", n: null, at: null },
    { name: "Kelas 2", n: 9, at: new Date("2026-01-01") },
  ];
  const fields = { name: (r: typeof rows[number]) => r.name, n: (r: typeof rows[number]) => r.n, at: (r: typeof rows[number]) => r.at };
  const ordered = (key: string, dir = "asc") => sortRows(rows, {sort: key, dir}, fields).map(r => rows.indexOf(r));
  assert.deepEqual(ordered("name"), [1, 3, 0, 2]);
  assert.deepEqual(ordered("n", "desc"), [1, 0, 3, 2]);
  assert.deepEqual(ordered("at"), [0, 3, 1, 2]);
  assert.deepEqual(ordered("constructor"), [0, 1, 2, 3]);
});
