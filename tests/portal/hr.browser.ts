import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, type Page } from "playwright-core";
import { Client } from "pg";
import { hashPassword } from "../../src/lib/password";

test("layanan HR di Home, antrean sesuai tugas, dan penarikan sekali klik", { timeout: 180_000 }, async (t) => {
  const local = ["127.0.0.1", "localhost", "[::1]"];
  const database = new URL(process.env.DATABASE_URL ?? "postgres://invalid/invalid");
  const app = new URL(process.env.HR_TEST_APP_URL ?? "http://127.0.0.1:3000");
  assert.ok(local.includes(database.hostname) && /^\/[\w-]+_test$/.test(database.pathname),
    "Gunakan PostgreSQL lokal khusus uji dengan akhiran _test.");
  assert.ok(local.includes(app.hostname) && ["http:", "https:"].includes(app.protocol), "Gunakan aplikasi uji lokal.");
  const db = new Client({ connectionString: database.href });
  await db.connect();
  t.after(() => db.end());
  const browser = await chromium.launch({ executablePath: process.env.HR_TEST_CHROMIUM });
  t.after(() => browser.close());
  const pass = randomBytes(20).toString("base64url");
  const passwordHash = hashPassword(pass);
  const ids: string[] = [];
  const requestId = randomUUID();
  const approvedId = randomUUID();
  const entitlementId = randomUUID();
  const durationTypeId = randomUUID();

  async function createAccount(name: string, roles: string[], hasEmployee = true) {
    const id = randomUUID();
    ids.push(id);
    const email = id + "@example.invalid";
    await db.query('INSERT INTO "user"(id,email) VALUES ($1,$2)', [id, email]);
    await db.query("INSERT INTO profile(id,user_id,full_name) VALUES ($1,$1,$2)", [id, name]);
    await db.query("INSERT INTO auth_account(id,email,name,password_hash,profile_id) VALUES ($1,$2,$3,$4,$1)",
      [id, email, name, passwordHash]);
    await db.query("INSERT INTO profile_role(profile_id,role_code) SELECT $1,unnest($2::text[])", [id, roles]);
    if (hasEmployee) {
      await db.query("INSERT INTO hr_employee(id,profile_id,code,starts_on) VALUES ($1,$1,$2,'2020-01-01')", [id, id]);
    }
    return { id, email };
  }

  async function login(email: string, entrance: "member" | "staff" = "staff") {
    const context = await browser.newContext({ baseURL: app.origin, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto("/masuk/" + entrance);
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[type=password]').fill(pass);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await page.waitForURL(url => url.pathname === "/portal");
    return page;
  }

  const tile = (page: Page) => page.locator('a[href="/hr"]').filter({ hasText: "Cuti" });
  const requestLink = (page: Page) => page.locator('a[href="/hr/requests/' + requestId + '"]');

  async function capture(page: Page, filename: string) {
    if (!process.env.HR_TEST_SCREENSHOTS) return;
    const dir = process.env.HR_TEST_SCREENSHOTS;
    await mkdir(dir, { recursive: true });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.screenshot({ path: path.join(dir, filename) });
  }

  try {
    const owner = await createAccount("Pegawai Uji Portal", ["karyawan", "anggota"]);
    const manager = await createAccount("Atasan Uji Portal", ["atasan_1", "karyawan", "pewawancara"]);
    const hrd = await createAccount("HRD Uji Portal", ["hrd"]);
    const other = await createAccount("Atasan Lain", ["atasan_1"]);
    const superAdmin = await createAccount("Admin Uji Portal", ["superadmin"]);
    const member = await createAccount("Member Uji Portal", ["anggota"], false);
    await db.query(`INSERT INTO hr_request(id,employee_id,assigned_approver,type_id,start_date,end_date,
      fraction,segment,reason,status,snapshot,idempotency_key)
      VALUES ($1,$2,$3,'ANNUAL',CURRENT_DATE,CURRENT_DATE,1,'FULL','Uji tombol pembatalan',
        'PENDING','{"days":[],"total":1}',gen_random_uuid())`, [requestId, owner.id, manager.id]);

    await db.query(`INSERT INTO hr_entitlement(id,employee_id,year,bucket,usable_until)
      VALUES ($1,$2,EXTRACT(YEAR FROM CURRENT_DATE),'FREE',CURRENT_DATE + 365)`, [entitlementId, manager.id]);
    await db.query(`INSERT INTO hr_leave_ledger(entitlement_id,event,available_delta,reason)
      VALUES ($1,'GRANT',9,'Hak uji')`, [entitlementId]);
    await db.query(`INSERT INTO hr_request(id,employee_id,type_id,start_date,end_date,fraction,segment,
      reason,status,snapshot,idempotency_key) VALUES ($1,$2,'SICK_LIGHT',CURRENT_DATE,CURRENT_DATE,0.5,
      'AM','Riwayat uji','APPROVED','{"days":[],"total":0.5}',gen_random_uuid())`, [approvedId, manager.id]);
    await db.query(`INSERT INTO hr_request_day(request_id,employee_id,date,fraction,department_id)
      VALUES ($1,$2,CURRENT_DATE,1,'EUNIKE')`, [approvedId, manager.id]);
    await db.query(`INSERT INTO notification(user_id,modul,message,link)
      VALUES ($1,'hr','Status permohonan berubah: APPROVED.',$2)`, [manager.id, "/hr/requests/" + approvedId]);

    await db.query(`INSERT INTO hr_leave_type(id,name,category,active,deduction,max_days,half_day,two_hours,four_hours,full_day)
      VALUES ($1,'Izin Uji Durasi','IZIN',true,'FREE',5,true,true,true,true)`, [durationTypeId]);

    const bpe = await createAccount("Petugas BPE", ["admin_bpe"], false);
    const bpeHome = await login(bpe.email);
    assert.equal(await bpeHome.getByRole("region", { name: "Staf", exact: true }).count(), 0);
    await bpeHome.getByRole("region", { name: "Member", exact: true }).getByRole("link", { name: "Absensi calon SK" }).click();
    await bpeHome.waitForURL(url => url.pathname === "/staf/absensi");
    await bpeHome.context().close();
    for (const account of [member, superAdmin]) {
      const page = await login(account.email, "member");
      assert.equal(await tile(page).count(), 0);
      if (account === member) {
        assert.equal(await page.getByRole("region", { name: "Staf", exact: true }).count(), 0);
        const memberCards = page.getByRole("region", { name: "Member", exact: true });
        await memberCards.getByRole("link", { name: "Kehadiran", exact: true }).click();
        await page.getByRole("heading", {name:"Scan QR"}).waitFor();
        await page.getByLabel("Pilih gambar QR").waitFor();
        await db.query(`INSERT INTO notification(user_id,modul,message)
          VALUES($1,'sk','Pengumuman pribadi anggota'),($1,'hr','Pesan akses HR'),($2,'sk','Pengumuman akun lain')`,
          [member.id,owner.id]);
        const nav = page.getByRole("navigation", {name:"Navigasi utama"});
        await nav.getByRole("link", {name:"Pengumuman"}).click();
        await page.getByText("Pengumuman pribadi anggota", {exact:true}).waitFor();
        assert.equal(await page.getByText("Pesan akses HR", {exact:true}).count(), 0);
        assert.equal(await page.getByText("Pengumuman akun lain", {exact:true}).count(), 0);
        const ambiguous = randomUUID();
        ids.push(ambiguous);
        await db.query("INSERT INTO profile(id,user_id) VALUES($1,$2)", [ambiguous,member.id]);
        await page.reload();
        await page.getByText("Belum ada pengumuman untuk Anda.", {exact:true}).waitFor();
        await db.query("DELETE FROM profile WHERE id=$1", [ambiguous]);
        await nav.getByRole("link", {name:"Home",exact:true}).click();
        await memberCards.getByRole("button", { name: "Laporan Absen" }).click();
        await page.getByText("Laporan kehadiran pribadi belum tersedia.", { exact: false }).first().waitFor();
        assert.equal(new URL(page.url()).pathname, "/portal");
        await page.goto("/kalender?modul=hr");
        const legend = page.getByRole("group", { name: "Legenda agenda" });
        await legend.getByText("SK", { exact: true }).waitFor();
        assert.equal(await legend.getByText("Kepegawaian", { exact: true }).count(), 0);
      }
      await page.goto("/hr/approval");
      assert.notEqual(new URL(page.url()).pathname, "/hr/approval");
      await page.context().close();
    }
    const supervisor = await login(manager.email);
    assert.match(await tile(supervisor).innerText(), /1/);
    await capture(supervisor, "home.png");
    await supervisor.getByRole("region", { name: "Staf", exact: true }).getByRole("button", { name: "Kehadiran", exact: true }).click();
    await supervisor.getByText("Absensi staf belum tersedia.", { exact: false }).first().waitFor();
    await tile(supervisor).click();
    await supervisor.getByRole("heading", { name: "Cuti, Sakit, dan Izin", exact: true }).waitFor();
    await supervisor.getByText("Sakit Ringan", { exact: true }).waitFor();
    assert.match(await supervisor.getByRole("region", { name: "Saldo cuti" }).innerText(), /9 hari/);
    await capture(supervisor, "layanan.png");
    await supervisor.getByRole("link", { name: /Persetujuan tim/i }).click();
    await requestLink(supervisor).waitFor();
    for (const account of [hrd, other]) {
      const page = await login(account.email);
      assert.equal(await page.getByRole("region", { name: "Staf", exact: true }).count(), 0);
      await page.goto("/hr/approval");
      await page.waitForURL(url => url.pathname === "/hr/approval");
      await page.getByRole("heading", { name: "Persetujuan tim", exact: true }).waitFor();
      const nextPage = page.getByRole("navigation", { name: "Halaman daftar permohonan" })
        .getByRole("link", { name: "Berikutnya", exact: true });
      while (await requestLink(page).count() === 0 && await nextPage.count() > 0) {
        const nextUrl = new URL((await nextPage.getAttribute("href"))!, page.url());
        await nextPage.click();
        await page.waitForURL(nextUrl.href);
      }
      assert.equal(await requestLink(page).count(), account === hrd ? 1 : 0);
      if (account === other) {
        await page.goto("/hr/requests/" + requestId);
        assert.equal(await page.getByText("Uji tombol pembatalan", { exact: true }).count(), 0);
      }
      await page.context().close();
    }
    const employee = await login(owner.email, "member");
    await employee.getByRole("heading", { name: "Agenda Berikutnya" }).waitFor();
    await tile(employee).click();
    await employee.getByRole("heading", { name: "Cuti, Sakit, dan Izin", exact: true }).waitFor();
    await employee.getByRole("link", { name: /Ajukan permohonan/i }).click();
    await employee.locator("select[name=type]").selectOption(durationTypeId);
    const duration = employee.locator("select[name=segment]");
    const startDate = employee.locator("input[name=start]");
    const endDate = employee.locator("input[name=end]");
    await duration.selectOption("FULL");
    await startDate.fill("2027-05-12");
    await endDate.fill("2027-05-14");
    for (const segment of ["H2", "H4", "AM", "PM"]) {
      await duration.selectOption(segment);
      assert.equal(await employee.locator('input[type=date]:visible').count(), 1);
      assert.equal(await endDate.inputValue(), await startDate.inputValue());
      await startDate.fill("2027-05-13");
      assert.equal(await endDate.inputValue(), "2027-05-13");
    }
    await duration.selectOption("FULL");
    assert.equal(await employee.locator('input[type=date]:visible').count(), 2);
    employee.once("dialog", dialog => dialog.accept());
    await employee.goto("/hr");
    assert.equal(await employee.getByRole("link", { name: /Persetujuan tim/i }).count(), 0);
    for (const width of [360, 768, 1280]) {
      await employee.setViewportSize({ width, height: 844 });
      assert.ok(await employee.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const nav = employee.getByRole("navigation", { name: "Navigasi utama" });
      const labels = ["Home", "Kalender", "Scan QR", "Pengumuman", "Profil"];
      assert.deepEqual(await nav.getByRole("link").allTextContents(), labels);
      for (const label of labels) {
        assert.equal(await nav.getByRole("link", { name: label, exact: true }).isVisible(), true);
      }
    }
    const disclosure = employee.locator("summary").filter({ hasText: /Rincian saldo/i });
    await disclosure.focus();
    const before = await disclosure.evaluate(el => el.closest("details")?.open);
    await disclosure.press("Enter");
    assert.equal(await disclosure.evaluate(el => el.closest("details")?.open), !before);
    await employee.getByRole("link", { name: "Lihat semua", exact: true }).click();
    await requestLink(employee).click();
    await employee.getByRole("button", { name: "Batalkan permohonan", exact: true }).click();
    await employee.getByText("Ditarik", { exact: true }).waitFor();
    assert.equal((await db.query("SELECT status FROM hr_request WHERE id=$1", [requestId])).rows[0].status, "WITHDRAWN");
    await supervisor.reload();
    assert.equal(await requestLink(supervisor).count(), 0);
    await supervisor.goto("/portal");
    assert.doesNotMatch(await tile(supervisor).innerText(), /\d/);
  } finally {
    await db.query("DELETE FROM hr_decision WHERE request_id=$1", [requestId]);
    await db.query("DELETE FROM audit_log WHERE entity_id=$1", [requestId]);
    await db.query("DELETE FROM hr_request_day WHERE request_id=$1", [approvedId]);
    await db.query("DELETE FROM hr_request WHERE id=ANY($1::uuid[])", [[requestId, approvedId]]);
    await db.query("DELETE FROM hr_leave_ledger WHERE entitlement_id=$1", [entitlementId]);
    await db.query("DELETE FROM hr_entitlement WHERE id=$1", [entitlementId]);
    await db.query("DELETE FROM hr_leave_type WHERE id=$1", [durationTypeId]);
    await db.query("DELETE FROM hr_employee WHERE id=ANY($1::uuid[])", [ids]);
    await db.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])", [ids]);
    await db.query("DELETE FROM profile WHERE id=ANY($1::uuid[])", [ids]);
    await db.query('DELETE FROM "user" WHERE id=ANY($1::uuid[])', [ids]);
  }
});
