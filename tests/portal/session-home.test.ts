import assert from "node:assert/strict";
import { test } from "node:test";
import { canManageHr, canManageSk, canUseAdminPortal, effectivePortalRoles, portalDestination, sessionHome } from "../../src/lib/portal-roles";
import { calendarModuleAccess } from "../../src/calendar/domain";
import type { Role } from "../../src/db/schema-auth";

type Case = [string, Role[], string[], boolean, boolean];
const cases: Case[] = [
  ["anggota lama", ["anggota"], [], false, false],
  ["anggota pada profil", [], ["anggota"], false, false],
  ["akun tanpa tugas", [], [], false, false],
  ["pengurus", [], ["anggota","pengurus_group"], false, false],
  ["anggota dan pewawancara", ["anggota"], ["pewawancara"], false, false],
  ["BPE lama", ["karyawan"], [], true, false],
  ["Admin BPE", [], ["admin_bpe"], true, false],
  ["pegawai HR", [], ["karyawan"], false, false],
  ["anggota dan Admin HRD", [], ["anggota","hrd"], false, true],
  ["BPE dan HRD", [], ["admin_bpe","hrd"], true, true],
  ["atasan", [], ["atasan_1","atasan_2"], false, false],
  ["superadmin lama", ["admin"], [], true, true],
  ["superadmin dan anggota", ["anggota"], ["karyawan","superadmin"], true, true],
];
for (const [name, legacy, roleCodes, sk, hr] of cases) {
  test(name, () => {
    const user = { roles: effectivePortalRoles(legacy, roleCodes), roleCodes };
    assert.equal(canManageSk(user), sk);
    assert.equal(canManageHr(user), hr);
    assert.equal(canUseAdminPortal(user), sk || hr);
    assert.equal(sessionHome(user), sk || hr ? "/admin/home" : "/portal");
  });
}

test("dua pintu mobile menuju beranda yang sama, admin terpisah", () => {
  for (const portal of ["member","staff"] as const) {
    assert.equal(portalDestination(portal,""), "/portal");
    assert.equal(portalDestination(portal,"/staf"), "/portal");
    assert.equal(portalDestination(portal,"/admin/akun"), "/portal");
    assert.equal(portalDestination(portal,"/hr/admin/policy"), "/portal");
    assert.equal(portalDestination(portal,"/wawancara/abc"), "/wawancara/abc");
    assert.equal(portalDestination(portal,"/password"), "/password?portal=" + portal);
  }
  assert.equal(portalDestination("admin","/portal"), "/admin/home");
  assert.equal(portalDestination("admin","/admin/hrd?year=2026"), "/admin/hrd?year=2026");
  assert.equal(portalDestination("admin","/hr/admin/policy"), "/hr/admin/policy");
});

test("tujuan masuk terikat ke rute dan portal", () => {
  for (const next of ["https://example.test","//example.test","/\\example.test","/hr/../../admin/akun","/administer","/masuk/admin"]) {
    assert.equal(portalDestination("member", next), "/portal");
  }
});

test("pindah pintu sebelum membaca halaman desktop dan mempertahankan tautan detail", async () => {
  const { NextRequest } = await import("next/server.js");
  const { middleware } = await import("../../src/middleware");
  const url = "https://eunike.invalid/admin/pendaftaran?s=diterima";
  const session = "eunike_session=test-placeholder";
  for (const cookie of ["", session + "; eunike_portal=member", session + "; eunike_portal=staff"]) {
    const response = middleware(new NextRequest(url, { headers: { cookie } }));
    const next = new URL(response.headers.get("location")!);
    assert.equal(next.pathname, "/masuk/admin");
    assert.equal(next.searchParams.get("next"), "/admin/pendaftaran?s=diterima");
  }
  assert.equal(middleware(new NextRequest(url, {
    headers: { cookie: session + "; eunike_portal=admin" },
  })).headers.get("location"), null);
  assert.equal(middleware(new NextRequest(url, { method: "POST" })).headers.get("location"), null);
});

test("legenda kalender mengikuti peran pribadi dan kewenangan desktop", () => {
  const scenarios: [Role[], string[], boolean, boolean][] = [
    [["anggota"], [], true, false],
    [[], ["pengurus_group"], true, false],
    [[], ["anak"], true, false],
    [[], ["karyawan"], false, true],
    [["karyawan"], [], true, false],
    [[], ["admin_bpe", "karyawan"], true, true],
    [[], ["pewawancara", "atasan_1"], true, true],
    [[], ["atasan_2"], false, true],
    [[], ["hrd"], false, true],
    [[], ["superadmin"], false, false],
    [[], [], false, false],
  ];
  for (const [legacy, roleCodes, sk, hr] of scenarios) {
    const user = { roles: effectivePortalRoles(legacy, roleCodes), roleCodes };
    assert.deepEqual(calendarModuleAccess(user, "personal"), { sk, hr });
    assert.deepEqual(calendarModuleAccess(user, "admin"), { sk: canManageSk(user), hr: canManageHr(user) });
  }
});
