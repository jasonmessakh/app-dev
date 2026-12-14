import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { chromium, type Page } from "playwright-core";
import { Client } from "pg";
import { today } from "../../src/hr/domain";
import { hashPassword } from "../../src/lib/password";

test("Atasan mengoreksi izin dari riwayat tim dan pegawai melihat saldo dan riwayat terbaru", { timeout: 120_000 }, async t => {
  const database = new URL(process.env.DATABASE_URL ?? "postgres://invalid/invalid");
  const app = new URL(process.env.HR_TEST_APP_URL ?? "http://127.0.0.1:3000");
  const loopback = new Set(["127.0.0.1", "localhost", "[::1]"]);
  assert.ok(loopback.has(database.hostname) && ["postgres:", "postgresql:"].includes(database.protocol) && /^\/[\w-]+_test$/.test(database.pathname));
  assert.ok(loopback.has(app.hostname) && ["http:", "https:"].includes(app.protocol));

  const db = new Client({ connectionString: database.href });
  await db.connect();
  t.after(() => db.end());
  const browser = await chromium.launch({ executablePath: process.env.HR_TEST_CHROMIUM });
  t.after(() => browser.close());

  const manager = randomUUID(), employee = randomUUID(), request = randomUUID();
  const source = randomUUID(), target = randomUUID(), entitlement = randomUUID();
  const actors = [manager, employee];
  const password = randomBytes(18).toString("base64url");
  const hashed = hashPassword(password);
  const on = today();
  const year = Number(on.slice(0, 4));
  const targetName = "Cuti uji " + target.slice(0, 8);
  const sourceName = "Izin uji " + source.slice(0, 8);
  const reason = "Karyawan kembali setelah enam jam.";
  const detail = "/hr/requests/" + request;

  let activePage: Page | undefined;

  async function signIn(id: string) {
    const context = await browser.newContext({ baseURL: app.origin, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    activePage = page;
    await page.goto("/masuk/staff");
    await page.getByLabel("Email", { exact: true }).fill(id + "@example.invalid");
    await page.getByLabel("Kata sandi", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await page.waitForURL(url => url.pathname === "/portal");
    await page.locator('a[href="/hr"]').first().click();
    return page;
  }

  async function openFromTeam(page: Page, approved: boolean) {
    await page.getByRole("link", { name: /Persetujuan tim/ }).click();
    if (approved) await page.getByRole("link", { name: "Riwayat penugasan saya" }).click();
    await page.locator('main a[href="' + detail + '"]').click();
    await page.waitForURL(url => url.pathname === detail);
  }

  try {
    for (const id of actors) {
      const email = id + "@example.invalid";
      const name = id === manager ? "Atasan Koreksi Uji" : "Pegawai Koreksi Uji";
      await db.query('INSERT INTO "user"(id,email) VALUES($1,$2)', [id,email]);
      await db.query("INSERT INTO profile(id,user_id,full_name) VALUES($1,$1,$2)", [id,name]);
      await db.query("INSERT INTO auth_account(id,profile_id,email,name,password_hash) VALUES($1,$1,$2,$3,$4)", [id,email,name,hashed]);
      await db.query("INSERT INTO profile_role(profile_id,role_code) SELECT $1,unnest($2::text[])", [id,id === manager ? ["atasan_1","karyawan"] : ["karyawan"]]);
      await db.query("INSERT INTO hr_employee(id,profile_id,code,starts_on) VALUES($1,$1,$2,'2020-01-01')", [id,id]);
      await db.query("INSERT INTO hr_assignment(employee_id,department_id,effective_on) VALUES($1,'EUNIKE','2020-01-01')", [id]);
    }
    await db.query("INSERT INTO hr_reporting_line(employee_id,manager_id) VALUES($1,$2)", [employee,manager]);
    await db.query(`INSERT INTO hr_leave_type(id,name,category,active,deduction,two_hours,half_day,full_day)
      VALUES ($1,$2,'IZIN',true,'NONE',true,false,false), ($3,$4,'CUTI',true,'FREE',false,true,true)`,
      [source, sourceName, target, targetName]);
    await db.query("INSERT INTO hr_entitlement(id,employee_id,year,bucket,usable_until) VALUES($1,$2,$3,'FREE',$4)",
      [entitlement,employee,year,(year + 1) + "-12-31"]);
    await db.query("INSERT INTO hr_leave_ledger(entitlement_id,event,available_delta,reason) VALUES($1,'GRANT',0.5,'Hak uji')", [entitlement]);
    const snapshot = {
      total: 0.25, counting: "WORKING", ruleVersion: 1, calendarVersions: {},
      days: [{ date: on, amount: 0.25, workAmount: 0.25, reportAmount: 1, department: "EUNIKE", reason: "Hari kerja" }],
    };
    await db.query(`INSERT INTO hr_request(id,employee_id,assigned_approver,type_id,start_date,end_date,
      fraction,segment,reason,status,snapshot,idempotency_key)
      VALUES ($1,$2,$3,$4,$5,$5,0.25,'H2','Keperluan pribadi','PENDING',$6,gen_random_uuid())`,
      [request,employee,manager,source,on,snapshot]);

    const reviewer = await signIn(manager);
    await openFromTeam(reviewer, false);
    await reviewer.locator('select[name="action"]').selectOption("APPROVE");
    await reviewer.getByRole("button", { name: "Simpan keputusan" }).click();
    await reviewer.getByText("Disetujui", { exact: true }).first().waitFor();

    await reviewer.goto("/hr");
    await openFromTeam(reviewer, true);
    await reviewer.locator("summary").filter({hasText: "Koreksi permohonan"}).click();
    await reviewer.locator('select[name="typeId"]').selectOption(target);
    await reviewer.locator('select[name="segment"]').selectOption("FULL");
    await reviewer.getByLabel("Alasan koreksi").fill(reason);
    const form = reviewer.locator("form").filter({has: reviewer.locator('[name="typeId"]')});
    await form.getByText(/[-−]0,5\s*hari/).first().waitFor();
    await form.getByRole("button", { name: "Simpan koreksi" }).click();
    await reviewer.getByRole("heading", { name: targetName, exact: true }).waitFor();
    await reviewer.getByText("Dikoreksi oleh Atasan 1", { exact: true }).first().waitFor();

    const owner = await signIn(employee);
    assert.match(await owner.getByRole("region", {name:"Saldo cuti"}).innerText(), /[-−]0,5/);
    await owner.locator('main a[href="' + detail + '"]').first().click();
    await owner.getByRole("heading", { name: targetName, exact: true }).waitFor();
    await owner.getByRole("listitem").filter({ hasText: reason }).first().waitFor();
    assert.equal(await owner.locator('summary').filter({hasText:"Koreksi permohonan"}).count(),0);
    const result = await db.query(`SELECT r.status, r.type_id, d.date::text AS date, d.fraction::float8 AS amount
      FROM hr_request r JOIN hr_request_day d ON d.request_id=r.id WHERE r.id=$1`, [request]);
    assert.deepEqual(result.rows, [{status:"APPROVED",type_id:target,date:on,amount:1}]);
  } catch (error) {
    if (activePage && !activePage.isClosed()) {
      const url = new URL(activePage.url());
      const controls = await activePage.locator("main select, main button, main summary").evaluateAll(nodes =>
        nodes.map(node => node.getAttribute("name") || node.textContent?.trim().slice(0, 60)));
      console.error("Halaman saat pengujian gagal", url.pathname, controls);
    }
    throw error;
  } finally {
    await db.query("DELETE FROM hr_request_correction WHERE request_id=$1",[request]);
    await db.query("DELETE FROM hr_leave_ledger WHERE entitlement_id=$1",[entitlement]);
    await db.query("DELETE FROM hr_allocation WHERE request_id=$1",[request]);
    await db.query("DELETE FROM hr_decision WHERE request_id=$1",[request]);
    await db.query("DELETE FROM hr_request_day WHERE request_id=$1",[request]);
    await db.query("DELETE FROM hr_request WHERE id=$1",[request]);
    await db.query("DELETE FROM hr_entitlement WHERE id=$1",[entitlement]);
    await db.query("DELETE FROM hr_leave_type WHERE id=ANY($1::text[])",[[source,target]]);
    await db.query("DELETE FROM audit_log WHERE entity_id=$1",[request]);
    await db.query("DELETE FROM notification WHERE user_id=ANY($1::uuid[])",[actors]);
    await db.query("DELETE FROM hr_reporting_line WHERE employee_id=$1",[employee]);
    await db.query("DELETE FROM hr_assignment WHERE employee_id=ANY($1::uuid[])",[actors]);
    await db.query("DELETE FROM hr_employee WHERE id=ANY($1::uuid[])",[actors]);
    await db.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])",[actors]);
    await db.query("DELETE FROM profile WHERE id=ANY($1::uuid[])",[actors]);
    await db.query('DELETE FROM "user" WHERE id=ANY($1::uuid[])',[actors]);
  }
});
