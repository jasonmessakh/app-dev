import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { Pool } from "pg";
import { hashPassword } from "../../src/lib/password";
import { localHosts, requireTestDatabase } from "../family/test-database";

test("Member dan Staff melihat profil yang sama, edit biodata dan ganti kata sandi mencabut kedua sesi", async t => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  t.after(() => pool.end());
  await requireTestDatabase(pool);
  const app = new URL(process.env.SK_TEST_APP_URL || "http://localhost:3000");
  assert.ok(localHosts.has(app.hostname));
  const browser = await chromium.launch({ executablePath: process.env.SK_TEST_CHROMIUM });
  t.after(() => browser.close());
  const id = randomUUID(), email = id + "@example.invalid";
  const password = randomBytes(18).toString("base64url");
  const next = randomBytes(18).toString("base64url");
  try {
    await pool.query("INSERT INTO profile(id,full_name,profile_email) VALUES ($1,'Nama Awal',$2)", [id,email]);
    await pool.query("INSERT INTO auth_account(id,profile_id,email,name,password_hash) VALUES ($1,$1,$2,'Nama Awal',$3)", [id,email,hashPassword(password)]);
    await pool.query("INSERT INTO profile_role(profile_id,role_code) VALUES ($1,'anggota'),($1,'karyawan')", [id]);
    const login = async (portal: string, pass: string) => {
      const page = await browser.newPage({ baseURL: app.origin, viewport: { width: 390, height: 844 } });
      await page.goto("/masuk/" + portal);
      await page.locator('input[name="email"]').fill(email);
      await page.locator('input[type="password"]').fill(pass);
      await page.getByRole("button", { name:"Masuk", exact:true }).click();
      await page.waitForURL(url => url.pathname === "/portal");
      return page;
    };
    const member = await login("member",password);
    const staff = await login("staff",password);
    await member.goto("/profil");
    await member.getByRole("link",{name:"Edit profil"}).click();
    await member.getByLabel("Nama lengkap",{exact:true}).fill("Nama Pembaruan");
    await member.getByLabel("Nomor HP",{exact:true}).fill("081234");
    await member.getByRole("button",{name:"Simpan profil"}).click();
    await member.getByRole("status").filter({hasText:"Profil berhasil disimpan"}).waitFor();
    await staff.goto("/profil");
    await staff.getByRole("heading",{name:"Nama Pembaruan"}).waitFor();
    assert.equal(await staff.locator("dd").filter({hasText:"081234"}).count(),1);
    await member.getByRole("link",{name:"Ganti kata sandi"}).click();
    await member.getByLabel("Kata sandi saat ini",{exact:true}).fill(password);
    await member.getByLabel("Kata sandi baru",{exact:true}).fill(next);
    await member.getByLabel("Ulangi kata sandi baru",{exact:true}).fill(next);
    await member.getByRole("button",{name:"Simpan dan masuk ulang"}).click();
    await member.waitForURL(url => url.pathname === "/masuk/member");
    await staff.goto("/profil");
    await staff.waitForURL(url => url.pathname.startsWith("/masuk/"));
    const renewed = await login("member",next);
    await renewed.goto("/profil");
    await renewed.getByRole("heading",{name:"Nama Pembaruan"}).waitFor();
  } finally {
    await pool.query("DELETE FROM auth_session WHERE account_id=$1",[id]);
    await pool.query("DELETE FROM auth_account WHERE id=$1",[id]);
    await pool.query("DELETE FROM profile_role WHERE profile_id=$1",[id]);
    await pool.query("DELETE FROM profile WHERE id=$1",[id]);
  }
});
