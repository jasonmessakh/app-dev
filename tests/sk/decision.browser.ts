import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Client } from "pg";
import { chromium, type Page } from "playwright-core";
import { hashPassword } from "../../src/lib/password";

const list = "/admin/pendaftaran";
const loopback = new Set(["127.0.0.1", "localhost", "[::1]"]);
const decisions = [["Terima", "diterima"], ["Tolak", "ditolak"], ["Reset", "diajukan"]] as const;

async function assertDetail(page: Page, status: string) {
  for (const name of ["Keputusan", "Ringkasan"]) {
    const header = page.getByRole("heading", { name, exact: true }).locator("..");
    await header.getByText(status, { exact: true }).waitFor();
  }
  assert.equal(await page.getByRole("heading", { name: "Daftar Ulang", exact: true }).isVisible(), status === "diterima");
  assert.equal(await page.evaluate(() => document.contentType), "text/html");
}

test("Keputusan SK lewat halaman detail", { timeout: 120_000 }, async (t) => {
  const database = URL.parse(process.env.DATABASE_URL ?? "");
  const app = URL.parse(process.env.SK_TEST_APP_URL ?? "http://127.0.0.1:3000");
  assert.ok(database && ["postgres:", "postgresql:"].includes(database.protocol) &&
    loopback.has(database.hostname) && /^\/[\w-]+_test$/.test(database.pathname),
    "Gunakan DATABASE_URL PostgreSQL lokal berakhiran _test.");
  assert.ok(app && ["http:", "https:"].includes(app.protocol) && loopback.has(app.hostname) &&
    !app.username && !app.password, "Gunakan URL aplikasi uji lokal.");

  const accountId = randomUUID();
  const id = randomUUID();
  const control = randomUUID();
  const email = `sk-${accountId}@example.invalid`;
  const passphrase = randomBytes(24).toString("base64url");
  const detail = `${list}/${id}`;
  const browser = await chromium.launch({ executablePath: process.env.SK_TEST_CHROMIUM });
  t.after(() => browser.close());
  const db = new Client({ connectionString: database.href });
  await db.connect();
  t.after(() => db.end());
  const active = await db.query("SELECT current_database() AS name");
  assert.equal(active.rows[0].name, database.pathname.slice(1), "Basis data uji yang terhubung");

  async function assertDatabase(expected: string) {
    const { rows } = await db.query("SELECT id, status FROM registration_sk WHERE id = ANY($1::uuid[])", [[id, control]]);
    assert.equal(rows.find(row => row.id === id)?.status, expected, "Status pendaftaran di PostgreSQL");
    assert.equal(rows.find(row => row.id === control)?.status, "diajukan", "Status pendaftaran pembanding");
  }

  async function loginAndOpen(page: Page) {
    await page.goto(`/masuk/admin?next=${encodeURIComponent(list)}`);
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[type="password"]').fill(passphrase);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await page.waitForURL(url => url.pathname === list);
    await page.locator(`a[href="${detail}"]`).click();
    await page.waitForURL(url => url.pathname === detail);
    await assertDetail(page, "diajukan");
  }

  try {
    await db.query("INSERT INTO auth_account (id, email, name, password_hash, roles) VALUES ($1,$2,$3,$4,$5)",
      [accountId, email, "BPE Uji Keputusan", hashPassword(passphrase), JSON.stringify(["karyawan"])]);
    await db.query("INSERT INTO registration_sk (id) VALUES ($1), ($2)", [id, control]);

    for (const js of [true, false]) {
      await t.test(js ? "Klik setelah hidrasi React" : "Submit HTML tanpa JavaScript", async () => {
        const context = await browser.newContext({ baseURL: app.origin, javaScriptEnabled: js });
        try {
          const page = await context.newPage();
          await loginAndOpen(page);
          for (const [label, status] of decisions) {
            const [response] = await Promise.all([
              page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === detail),
              page.getByRole("button", { name: label, exact: true }).click(),
            ]);
            assert.equal(response.ok(), true);
            assert.equal(response.request().isNavigationRequest(), !js, "Jalur submit yang sedang diuji");
            if (js) assert.match(await response.headerValue("content-type") ?? "", /^text\/x-component\b/);
            await response.finished();
            await assertDatabase(status);
            await assertDetail(page, status);
            await page.reload();
            await assertDetail(page, status);
            await page.goto(`${list}?s=${status}`);
            const link = page.locator(`a[href="${detail}"]`);
            await link.locator("xpath=ancestor::tr").getByText(status, { exact: true }).waitFor();
            await link.click();
            await page.waitForURL(url => url.pathname === detail);
          }
        } finally {
          await context.close();
        }
      });
    }

    await t.test("Urutan berlaku sebelum batas 500 baris dengan filter status tetap aktif", async () => {
      const context = await browser.newContext({ baseURL: app.origin });
      const marker = randomUUID();
      try {
        const page = await context.newPage();
        await loginAndOpen(page);
        // Baris tertua sengaja berada di luar 500 terbaru, sekaligus pertama menurut nama.
        await db.query(`INSERT INTO registration_sk (full_name_husband, status, notes, created_at)
          SELECT CASE WHEN n = 0 THEN '000000 ' || $1 ELSE 'ZZ ' || $1 || n END,
            'ditunda', $1, now() - (501 - n) * interval '1 minute'
          FROM generate_series(0, 500) AS n`, [marker]);
        await page.goto(list + "?s=ditunda");
        const name = "000000 " + marker;
        assert.equal(await page.getByText(name, { exact: true }).count(), 0);
        const header = page.getByRole("columnheader", { name: /^Pasangan/ });
        await header.getByRole("link").click();
        await page.waitForURL(url => url.searchParams.get("sort") === "pasangan" && url.searchParams.get("dir") === "asc");
        await page.getByText(name, { exact: true }).waitFor();
        assert.equal(await header.getAttribute("aria-sort"), "ascending");
        assert.equal(new URL(page.url()).searchParams.get("s"), "ditunda");
      } finally {
        await db.query("DELETE FROM registration_sk WHERE notes=$1 AND status='ditunda'", [marker]);
        await context.close();
      }
    });

    await t.test("Formulir HTML lama masih dapat mengirim id", async () => {
      const context = await browser.newContext({ baseURL: app.origin, javaScriptEnabled: false });
      try {
        const page = await context.newPage();
        await loginAndOpen(page);
        const terima = page.getByRole("button", { name: "Terima", exact: true });
        const form = terima.locator("xpath=ancestor::form");
        await form.locator('input[name="registrationId"], input[name="id"]').evaluate(input => input.setAttribute("name", "id"));
        await terima.click();
        await assertDetail(page, "diterima");
        await assertDatabase("diterima");
        await page.getByRole("button", { name: "Reset", exact: true }).click();
        await assertDetail(page, "diajukan");
      } finally {
        await context.close();
      }
    });

    await t.test("Izin BPE dicabut setelah detail dibuka", async () => {
      const context = await browser.newContext({ baseURL: app.origin });
      try {
        const page = await context.newPage();
        await loginAndOpen(page);
        await db.query("UPDATE auth_account SET roles = '[]' WHERE id = $1", [accountId]);
        await page.getByRole("button", { name: "Terima", exact: true }).click();
        await page.waitForURL(url => url.pathname === "/masuk/admin" && url.searchParams.get("e") === "akses");
        await assertDatabase("diajukan");
      } finally {
        await context.close();
      }
    });
  } finally {
    await db.query("DELETE FROM registration_sk WHERE id = ANY($1::uuid[])", [[id, control]]);
    await db.query("DELETE FROM login_limit WHERE email = $1", [email]);
    await db.query("DELETE FROM auth_account WHERE id = $1", [accountId]);
  }
});
