import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { Client } from "pg";
import { hashPassword } from "../../src/lib/password";
import { prepareOfficialPolicy } from "../sk/official-policy-fixture";

test("Kelola akun tersaring, telusuri pemakaian tipe dan periksa ulang izin saat menyimpan", { timeout: 120_000 }, async t => {
  const url = new URL(process.env.DATABASE_URL ?? "postgres://invalid/invalid");
  const app = new URL(process.env.SK_TEST_APP_URL ?? "http://127.0.0.1:3000");
  const local = new Set(["127.0.0.1", "localhost", "[::1]"]);
  assert.ok(local.has(url.hostname) && ["postgres:", "postgresql:"].includes(url.protocol) && /^\/[\w-]+_test$/.test(url.pathname));
  assert.ok(local.has(app.hostname) && ["http:", "https:"].includes(app.protocol) && !app.username && !app.password);

  const db = new Client({ connectionString: url.href });
  await db.connect();
  t.after(() => db.end());
  assert.equal((await db.query("SELECT current_database() AS name")).rows[0].name, url.pathname.slice(1));
  const browser = await chromium.launch({ executablePath: process.env.SK_TEST_CHROMIUM });
  t.after(() => browser.close());
  const context = await browser.newContext({ baseURL: app.origin });
  const page = await context.newPage();
  const actor = randomUUID(), subject = randomUUID(), identity = randomUUID();
  const type = randomUUID(), group = randomUUID();
  const longGroupName = "KelompokLatihan" + group.replaceAll("-", "");
  const actorEmail = actor + "@example.invalid", email = subject + "@example.invalid";
  const password = randomBytes(24).toString("base64url");
  const officialType = "c765e554-95c6-4a54-a250-c0bdaff60716";
  let officialPolicy: Awaited<ReturnType<typeof prepareOfficialPolicy>> | undefined;

  try {
    await db.query('INSERT INTO "user"(id,email) VALUES($1,$2)', [identity,email]);
    await db.query("INSERT INTO profile(id,full_name,user_id) VALUES($1,$2,$3)", [subject,subject,identity]);
    await db.query("INSERT INTO profile_role(profile_id,role_code) VALUES($1,'anggota'),($1,'hrd')", [subject]);
    await db.query(`INSERT INTO auth_account(id,email,name,password_hash,roles,profile_id)
      VALUES($1,$2,'Admin uji',$3,'["admin"]',NULL),($4::uuid,$5,$6,$3,'["karyawan"]',$4::uuid)`,
      [actor,actorEmail,hashPassword(password),subject,email,subject]);
    await db.query("INSERT INTO group_type(id,group_type_name) VALUES($1,$2)", [type,type]);
    await db.query('INSERT INTO "group"(id,group_name,group_type_id,is_active) VALUES($1,$2,$3,true)', [group,longGroupName,type]);
    await db.query(
      "INSERT INTO profile_group(profile_id,group_id,is_anggota,is_pengurus,status) VALUES($1,$2,true,false,'Aktif')",
      [subject, group]);

    await page.goto("/masuk/admin?next=/admin/akun");
    await page.locator('input[name=email]').fill(actorEmail);
    await page.locator('input[type=password]').fill(password);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await page.waitForURL(url => url.pathname === "/admin/akun");
    await page.getByLabel("Filter peran aplikasi").selectOption("anggota");
    await page.getByRole("button", { name: "Terapkan" }).click();
    await page.waitForURL(url => url.searchParams.get("role") === "anggota");

    const resetFilter = page.getByRole("link", { name: "Reset filter" });
    await resetFilter.hover();
    assert.equal(await resetFilter.evaluate(link => getComputedStyle(link).textDecorationLine), "none");

    const emailHeading = page.getByRole("columnheader", { name: /^Email/ });
    await emailHeading.getByRole("link").click();
    await page.waitForURL(url => url.searchParams.get("sort") === "email" && url.searchParams.get("dir") === "asc");
    assert.equal(await emailHeading.getAttribute("aria-sort"), "ascending");
    await emailHeading.getByRole("link").click();
    await page.waitForURL(url => url.searchParams.get("dir") === "desc");
    assert.equal(new URL(page.url()).searchParams.get("role"), "anggota");

    const row = page.getByRole("row").filter({ hasText: email });
    await row.locator("summary").click();
    assert.ok(await row.getByLabel("Admin BPE", { exact: true }).isChecked());
    assert.ok(await row.getByLabel("Anggota", { exact: true }).isChecked());
    await row.getByLabel("Anggota", { exact: true }).uncheck();
    await row.getByRole("button", { name: "Simpan akses" }).click();
    await page.waitForURL(url => url.searchParams.get("hasil") === "disimpan" && url.searchParams.get("role") === "anggota");
    assert.equal(new URL(page.url()).searchParams.get("sort"), "email");
    assert.equal(new URL(page.url()).searchParams.get("dir"), "desc");
    assert.equal(await row.count(), 0);
    assert.match(await page.getByRole("status").first().innerText(), /di luar filter/);
    const savedCodes = async () => (await db.query("SELECT role_code FROM profile_role WHERE profile_id=$1 ORDER BY role_code", [subject])).rows.map(r => r.role_code);
    assert.deepEqual(await savedCodes(), ["admin_bpe","hrd"]);

    await page.goto("/admin/group/tipe");
    await page.getByRole("columnheader", { name: /^Jumlah grup/ }).getByRole("link").click();
    await page.waitForURL(url => url.searchParams.get("sort") === "count");
    const typeRow = page.getByRole("row").filter({ hasText: type });
    await typeRow.getByRole("link").click();
    await page.waitForURL(url => url.pathname === "/admin/group" && url.searchParams.get("typeId") === type);
    const groupName = page.getByRole("link", { name: longGroupName, exact: true });
    const normalWidth = await groupName.evaluate(link => link.getBoundingClientRect().width);
    await groupName.hover();
    assert.equal(await groupName.evaluate(link => getComputedStyle(link).textDecorationLine), "none");
    assert.notEqual(await groupName.evaluate(link => getComputedStyle(link).backgroundColor), "rgba(0, 0, 0, 0)");
    assert.equal(await groupName.evaluate(link => link.getBoundingClientRect().width), normalWidth);
    await groupName.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(url => url.pathname === "/admin/group/" + group);
    const desktopViewport = page.viewportSize()!;
    await page.setViewportSize({ width: 360, height: 800 });
    await page.reload();

    const manageMember = page.getByRole("link", { name: "Kelola " + subject, exact: true });
    await manageMember.waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      "Nama grup dan label aksesibel harus tetap berada di dalam lebar layar");
    const tableOverflows = await manageMember.evaluate(link => {
      const box = link.closest("table")!.parentElement!;
      return box.scrollWidth > box.clientWidth;
    });
    assert.ok(tableOverflows, "Tabel anggota harus dapat digeser pada 360 px");
    await manageMember.scrollIntoViewIfNeeded();
    assert.ok(await manageMember.evaluate(link => {
      const box = link.closest("table")!.parentElement!;
      const action = link.getBoundingClientRect(), bounds = box.getBoundingClientRect();
      return box.scrollLeft > 0 && action.left >= bounds.left && action.right <= bounds.right + 1 && window.scrollX === 0;
    }), "Geser tabel untuk mencapai Kelola tanpa menggeser halaman");
    await manageMember.click();
    await page.waitForURL(url => url.searchParams.get("person") === subject && url.hash === "#kelola");
    await page.setViewportSize(desktopViewport);

    await page.locator("summary").filter({ hasText: "Pengaturan grup" }).click();
    const archive = page.getByRole("button", { name: "Arsipkan grup", exact: true });
    page.once("dialog", dialog => dialog.dismiss());
    await archive.click();
    assert.equal((await db.query('SELECT is_active FROM "group" WHERE id=$1', [group])).rows[0].is_active, true);
    page.once("dialog", dialog => dialog.accept());
    await archive.click();
    await page.getByRole("button", { name: "Aktifkan kembali grup", exact: true }).waitFor();
    assert.equal((await db.query('SELECT is_active FROM "group" WHERE id=$1', [group])).rows[0].is_active, false);

    // An already-open form must honor the actor's current authority at submission time.
    officialPolicy = await prepareOfficialPolicy(db, officialType, actor);
    const { initial } = officialPolicy;
    const policyPage = await context.newPage();
    await policyPage.goto("/admin/group/tipe");
    const policyRow = policyPage.locator(`tr[data-type-id="${officialType}"]`);
    await policyRow.locator("summary").click();
    await policyRow.getByLabel("Jenis peserta").selectOption("family");
    const roster = policyRow.getByLabel("Peserta yang diabsen dan dilaporkan");
    await roster.selectOption("combined");
    await policyRow.getByLabel("Jenis peserta").selectOption("children");
    await policyRow.getByLabel("Jenis peserta").selectOption("family");
    assert.equal(await roster.inputValue(), "combined");
    await roster.selectOption(initial.include_officers ? "members" : "separate");
    await policyRow.getByRole("button", {name: "Simpan aturan absensi"}).click();
    await policyRow.getByText("Perubahan tersimpan.").waitFor();
    const readPolicy = async () => (await db.query(`SELECT version,track_companions,include_officers
      FROM group_type_attendance_policy WHERE type_id=$1`, [officialType])).rows[0];
    const expected = {version: initial.version + 1, track_companions: true, include_officers: !initial.include_officers};
    assert.deepEqual(await readPolicy(), expected);
    await roster.selectOption(initial.include_officers ? "separate" : "members");
    await page.goto("/admin/akun?role=karyawan");
    await row.locator("summary").click();
    await row.getByLabel("Anggota", { exact: true }).check();
    await db.query(`UPDATE auth_account SET roles='["karyawan"]' WHERE id=$1`, [actor]);
    await row.getByRole("button", { name: "Simpan akses" }).click();
    await page.waitForURL(url => url.pathname === "/masuk/admin" && url.searchParams.get("e") === "akses");
    assert.deepEqual(await savedCodes(), ["admin_bpe","hrd"]);
    await policyRow.getByRole("button", {name: "Simpan aturan absensi"}).click();
    await policyPage.waitForURL(url => url.pathname === "/masuk/admin" && url.searchParams.get("e") === "akses");
    assert.deepEqual(await readPolicy(), expected);
    await policyPage.goto("/admin/group/tipe");
    assert.equal(await policyRow.getByText(/pendamping keluarga/).count(), 1);
    assert.equal(await policyRow.getByRole("button", {name: "Simpan aturan absensi"}).count(), 0);
    assert.equal(await policyPage.getByRole("link", {name: "Rekonsiliasi pendamping"}).count(), 0);
  } finally {
    await context.close();
    await officialPolicy?.restore();
    await db.query("DELETE FROM profile_group WHERE group_id=$1 AND profile_id=$2", [group, subject]);
    await db.query("DELETE FROM group_history WHERE group_id=$1 OR type_id=$2", [group,type]);
    await db.query("DELETE FROM group_type_attendance_policy WHERE type_id=$1", [type]);
    await db.query('DELETE FROM "group" WHERE id=$1', [group]);
    await db.query("DELETE FROM group_type WHERE id=$1", [type]);
    await db.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])", [[actor,subject]]);
    await db.query("DELETE FROM profile WHERE id=$1", [subject]);
    await db.query('DELETE FROM "user" WHERE id=$1', [identity]);
    await db.query("DELETE FROM login_limit WHERE email=$1", [actorEmail]);
  }
});
