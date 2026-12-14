import assert from "node:assert/strict";
import { test } from "node:test";
import type { Role } from "../../src/db/schema-auth";
import { accountResultPath, accountsWithRole, isPortalRole } from "../../src/app/admin/akun/role-filter";

const accounts: { id: string; roles: Role[]; codes: string[] }[] = [
  { id: "rangkap", roles: ["anggota"], codes: ["anggota", "pewawancara", "karyawan"] },
  { id: "tanpa-profil", roles: ["karyawan"], codes: [] },
  { id: "khusus-hr", roles: [], codes: ["karyawan"] },
  { id: "bpe-profil", roles: [], codes: ["admin_bpe"] },
];

test("satu akun rangkap muncul sekali untuk setiap perannya dan editor menerima semua peran", () => {
  for (const role of ["anggota", "interviewer"] as const) {
    const result = accountsWithRole(accounts, role);
    assert.deepEqual(result.map(row => row.id), ["rangkap"]);
    assert.deepEqual(result[0].access, ["anggota", "interviewer"]);
    assert.deepEqual(result[0].codes, accounts[0].codes);
  }
});

test("filter BPE mencakup akun lama tanpa profil dan pemetaan profil, serta membedakan penugasan HR", () => {
  assert.deepEqual(accountsWithRole(accounts, "karyawan").map(row => row.id), ["tanpa-profil", "bpe-profil"]);
  assert.deepEqual(accountsWithRole(accounts, "admin"), []);
  assert.equal(accountsWithRole(accounts, undefined).length, accounts.length);
  assert.deepEqual(accountsWithRole([], undefined), []);
});

test("kembali ke filter yang dikenal sesudah mutasi dan jelaskan bila akun keluar dari hasil", () => {
  assert.equal(accountResultPath("disimpan", "anggota", ["anggota", "karyawan"]), "/admin/akun?hasil=disimpan&role=anggota");
  assert.equal(accountResultPath("disimpan", "anggota", []), "/admin/akun?hasil=disimpan&role=anggota&diLuarFilter=1");
  assert.equal(accountResultPath("isian", "anggota"), "/admin/akun?hasil=isian&role=anggota");
  for (const value of [undefined, null, ["admin"], "karyawan_hr", "toString", "https://example.invalid"]) {
    assert.equal(isPortalRole(value), false);
    assert.equal(accountResultPath("disimpan", value), "/admin/akun?hasil=disimpan");
  }
});
