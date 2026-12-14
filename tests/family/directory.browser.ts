import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { pool } from "../../src/hr/db";
import { hashPassword } from "../../src/lib/password";
import { localHosts, requireTestDatabase } from "./test-database";

test("Server dan navigasi membatasi ketiga halaman keluarga pada Super Admin efektif", { timeout: 180_000 }, async t => {
  t.after(() => pool.end());
  await requireTestDatabase(pool);
  const app = new URL(process.env.SK_TEST_APP_URL ?? "http://127.0.0.1:3000");
  assert.ok(localHosts.has(app.hostname) && ["http:", "https:"].includes(app.protocol),
    "Gunakan aplikasi uji lokal yang terhubung ke database _test yang sama.");
  const browser = await chromium.launch({ executablePath: process.env.SK_TEST_CHROMIUM });
  t.after(() => browser.close());
  const pass = randomBytes(24).toString("base64url");
  const hash = hashPassword(pass);
  const familyId = randomUUID(), childId = randomUUID(), otherFamilyId = randomUUID();
  const familyName = "Keluarga Uji " + familyId, childName = "Anak Uji " + childId;
  const privateValue = "Profil-Uji-" + randomUUID();
  const familyAddress = "Alamat-Keluarga-Uji-" + randomUUID();
  const directory = "/admin/keluarga";
  const detail = directory + "/" + familyId;
  const member = detail + "/anggota/" + childId;
  const list = directory + "?q=" + encodeURIComponent(familyName);
  const accountIds: string[] = [];
  const cases: { title: string; legacy: string[]; codes: string[]; allowed: boolean }[] = [
    { title: "Legacy Super Admin", legacy: ["admin"], codes: [], allowed: true },
    { title: "Super Admin dan HRD", legacy: [], codes: ["superadmin", "hrd"], allowed: true },
    { title: "BPE", legacy: ["karyawan"], codes: [], allowed: false },
    { title: "HRD", legacy: [], codes: ["hrd"], allowed: false },
    { title: "BPE dan HRD", legacy: [], codes: ["admin_bpe", "hrd"], allowed: false },
    { title: "Member", legacy: [], codes: ["anggota"], allowed: false },
  ];
  try {
    await pool.query(`INSERT INTO family(id,family_name,family_address,marriage_date)
      VALUES($1,$2,$3,'2000-06-07'),($4,'Keluarga Uji Kosong',$3,NULL)`, [familyId, familyName, familyAddress, otherFamilyId]);
    await pool.query(`INSERT INTO profile(id,full_name,profile_email,profile_hp,va_account,is_role_child,birthday,is_maintenance,counter)
      VALUES($1,$2,$3,$3,$3,true,'2011-09-08',false,0)`, [childId, childName, privateValue]);
    await pool.query("INSERT INTO profile_family(family_id,profile_id,family_role_name) VALUES($1,$2,'Anak')",
      [familyId, childId]);
    const guest = await browser.newContext({ baseURL: app.origin });
    const guestPage = await guest.newPage();
    for (const target of [list, detail, member]) {
      await guestPage.goto(target);
      await guestPage.waitForURL(url => url.pathname === "/masuk/admin");
      assert.ok(!(await guestPage.locator("body").innerText()).includes(childName));
    }
    await guest.close();

    for (const actor of cases) {
      const id = randomUUID(), email = id + "@example.invalid";
      accountIds.push(id);
      await pool.query("INSERT INTO profile(id,full_name) VALUES($1,$2)", [id, actor.title]);
      await pool.query("INSERT INTO auth_account(id,email,name,password_hash,profile_id,roles) VALUES($1,$2,$3,$4,$1,$5)",
        [id, email, actor.title, hash, JSON.stringify(actor.legacy)]);
      await pool.query("INSERT INTO profile_role(profile_id,role_code) SELECT $1,unnest($2::text[])", [id, actor.codes]);
      const context = await browser.newContext({ baseURL: app.origin });
      try {
        const page = await context.newPage();
        const entrance = actor.title === "Member" ? "member" : "admin";
        await page.goto("/masuk/" + entrance);
        await page.locator('input[name="email"]').fill(email);
        await page.locator('input[type="password"]').fill(pass);
        await page.getByRole("button", { name: "Masuk", exact: true }).click();
        await page.waitForURL(url => url.pathname === (entrance === "admin" ? "/admin/home" : "/portal"));
        if (entrance === "admin") {
          const moduleCard = page.locator('main a[href="/admin/keluarga"]');
          assert.equal(await moduleCard.isVisible(), actor.allowed, actor.title);
          const desktop = page.locator('aside a[href="/admin/keluarga"]');
          assert.equal(await desktop.count(), 0, actor.title);
          await page.setViewportSize({ width: 390, height: 844 });
          await page.locator("header summary").click();
          const mobile = page.locator('header a[href="/admin/keluarga"]');
          assert.equal(await mobile.count(), 0, actor.title);
        }
        for (const [target, expected] of [[list, familyName], [detail, childName], [member, childName]]) {
          await page.goto(target);
          if (actor.allowed) {
            await page.getByText(expected, { exact: true }).first().waitFor();
            const contents = await page.content();
            if (target === member) {
              assert.ok((await page.locator("main").innerText()).includes(privateValue), "Rincian profil Super Admin");
              assert.equal(await page.locator("main dl dt").count(), 37);
              const field = (label: string) => page.locator("main dl div").filter({ has: page.getByText(label, { exact: true }).and(page.locator("dt")) }).locator("dd");
              assert.equal(await field("Tanggal lahir").innerText(), "8 September 2011");
              assert.equal(await field("Counter").innerText(), "0");
              assert.equal(await field("Maintenance").innerText(), "Tidak");
              assert.equal(await field("ID user").innerText(), "Belum tercatat");
            } else {
              assert.ok(!contents.includes(privateValue), "Kontak dikirim di luar detail anggota");
            }
            if (target === detail) {
              const text = await page.locator("main").innerText();
              assert.ok(text.includes(familyAddress) && text.includes("7 Juni 2000") && text.includes("8 September 2011"));
            }
            if (target === list) assert.ok(!contents.includes(familyAddress));
            if (actor.legacy.includes("admin")) {
              const sortKey = target === list ? "memberCount" : target === detail ? "birthday" : "status";
              for (const dir of ["asc", "desc"]) {
                await page.locator(`th a[href*="sort=${sortKey}"][href*="dir=${dir}"]`).click();
                await page.waitForURL(url => url.searchParams.get("dir") === dir && url.searchParams.get("sort") === sortKey);
                if (target === list) assert.equal(new URL(page.url()).searchParams.get("q"), familyName);
              }
            }
          } else {
            await page.waitForURL(url => url.pathname === "/masuk/admin");
            const body = await page.locator("body").innerText();
            assert.ok(!body.includes(familyName) && !body.includes(childName), actor.title);
            const html = await page.content();
            assert.ok(!html.includes(privateValue) && !html.includes(familyAddress), actor.title);
          }
        }
        if (actor.allowed) {
          await page.goto(directory + "/" + otherFamilyId + "/anggota/" + childId);
          const html = await page.content();
          assert.ok(!html.includes(childName) && !html.includes(privateValue), "Pasangan ID yang salah memperlihatkan profil");
        }
        if (actor.legacy.includes("admin")) {
          async function checkRestricted(destination: string) {
            for (const path of [directory, detail, member]) {
              await page.goto(path);
              await page.waitForURL(url => url.pathname === destination);
              const html = await page.content();
              assert.ok(!html.includes(familyName) && !html.includes(childName) && !html.includes(privateValue));
            }
          }
          await pool.query("UPDATE auth_account SET must_change_password=true WHERE id=$1", [id]);
          await checkRestricted("/password");
          await pool.query("UPDATE auth_account SET must_change_password=false,active=false WHERE id=$1", [id]);
          await checkRestricted("/masuk/admin");
          await pool.query("UPDATE auth_account SET active=true WHERE id=$1", [id]);
          const expired = await pool.query("UPDATE auth_session SET expires_at=now()-interval '1 minute' WHERE account_id=$1", [id]);
          assert.equal(expired.rowCount, 1);
          await checkRestricted("/masuk/admin");
        }
        if (actor.codes.includes("superadmin")) {
          await pool.query("DELETE FROM profile_role WHERE profile_id=$1 AND role_code='superadmin'", [id]);
          await page.goto(member);
          await page.waitForURL(url => url.pathname === "/masuk/admin");
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await pool.query("DELETE FROM profile_family WHERE family_id=$1", [familyId]);
    await pool.query("DELETE FROM family WHERE id=ANY($1::uuid[])", [[familyId, otherFamilyId]]);
    await pool.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])", [accountIds]);
    await pool.query("DELETE FROM profile WHERE id=ANY($1::uuid[])", [[childId, ...accountIds]]);
    await pool.query("DELETE FROM login_limit WHERE email=ANY($1::text[])", [accountIds.map(id => id + "@example.invalid")]);
  }
});
