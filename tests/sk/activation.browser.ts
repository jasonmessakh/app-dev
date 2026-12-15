import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Client } from "pg";
import { chromium } from "playwright-core";
import { hashPassword } from "../../src/lib/password";

const list = "/admin/daftar-ulang";
const local = new Set(["127.0.0.1", "localhost", "[::1]"]);

test("Keluarga memilih grup per orang dan BPE mengaktifkan dari daftar ulang", { timeout: 120_000 }, async t => {
  const database = URL.parse(process.env.DATABASE_URL ?? "");
  const app = URL.parse(process.env.SK_TEST_APP_URL ?? "http://127.0.0.1:3000");
  assert.ok(database && ["postgres:", "postgresql:"].includes(database.protocol) &&
    local.has(database.hostname) && /^\/[\w-]+_test$/.test(database.pathname), "Gunakan PostgreSQL lokal berakhiran _test.");
  assert.ok(app && ["http:", "https:"].includes(app.protocol) && local.has(app.hostname) && !app.username && !app.password,
    "Gunakan URL aplikasi uji lokal.");

  const browser = await chromium.launch({ executablePath: process.env.SK_TEST_CHROMIUM });
  t.after(() => browser.close());
  const db = new Client({ connectionString: database.href });
  await db.connect();
  t.after(() => db.end());
  assert.equal((await db.query("SELECT current_database() AS name")).rows[0].name, database.pathname.slice(1));

  const tag = randomUUID(), actor = randomUUID();
  const typeFor = {
    musik: "KTB Kelompok", doa: "KBK 1", baca: "KTB Kelompok",
    seni: "SK Anak Balita", renang: "SK Anak Balita", lama: "SK Anak Balita", guru: "SK Guru", lanjutan: "SK Anak Besar",
  };
  const groups = Object.fromEntries(Object.keys(typeFor).map(name => [name, randomUUID()]));
  const email = `bpe-${tag}@example.invalid`;
  const password = randomBytes(24).toString("base64url");
  function fixture(title: string) {
    const person = (role: string) => ({
      fullName: `${role} ${title} ${tag}`, email: `${role}-${title}-${tag}@example.invalid`.toLowerCase(), birthDate: "1990-05-12",
    });
    const anak = [1, 2].map(n => ({ fullName: `Anak ${n} ${title} ${tag}`, birthDate: `202${n}-01-08` }));
    return { id: randomUUID(), token: randomUUID(), suami: person("Ayah"), istri: person("Ibu"), anak };
  }
  const ready = fixture("Baru"), conflict = fixture("Konflik");
  conflict.istri.email = conflict.suami.email;
  const fixtures = [ready, conflict];
  const profileNames = fixtures.flatMap(f => [f.suami.fullName, f.istri.fullName, ...f.anak.map(child => child.fullName)]);
  const parentEmails = fixtures.flatMap(f => [f.suami.email, f.istri.email]);
  const staff = await browser.newContext({ baseURL: app.origin });
  const family = await browser.newContext({ baseURL: app.origin, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await db.query("INSERT INTO auth_account(id,email,name,password_hash,roles) VALUES($1,$2,'BPE Uji Aktivasi',$3,$4)",
      [actor, email, hashPassword(password), JSON.stringify(["karyawan"])]);
    const types = (await db.query<{ id: string; group_type_name: string }>(
      "SELECT id,group_type_name FROM group_type WHERE group_type_name=ANY($1::text[])", [Object.values(typeFor)])).rows;
    const typeIds = new Map(types.map(row => [row.group_type_name, row.id]));
    for (const [name, type] of Object.entries(typeFor)) {
      assert.ok(typeIds.get(type), "Siapkan master tipe untuk uji dengan npm run db:import:groups.");
      await db.query('INSERT INTO "group"(id,group_name,group_type_id,is_active,group_sorting) VALUES($1,$2,$3,true,$4)',
        [groups[name], name + " " + tag, typeIds.get(type), name === "musik" ? 10 : 0]);
    }
    for (const { id, token, suami, istri, anak } of fixtures) {
      await db.query("INSERT INTO registration_sk(id,status,full_name_husband,full_name_wife) VALUES($1,'diterima',$2,$3)",
        [id, suami.fullName, istri.fullName]);
      const filled = id === ready.id;
      await db.query(`INSERT INTO daftar_ulang(registration_sk_id,token,status,is_fill,filled_at,data)
        VALUES($1,$2,$3,$4,CASE WHEN $4 THEN now() END,$5)`, [id, token, filled ? "terisi" : "menunggu", filled, { suami, istri, anak }]);
    }

    const page = await staff.newPage();
    await page.goto("/masuk/admin?next=" + encodeURIComponent(list));
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await page.waitForURL(url => url.pathname === list);
    async function openPanel(f: typeof ready) {
      await page.getByRole("row").filter({ hasText: f.suami.fullName }).getByRole("link", { name: "Tinjau dan aktifkan" }).click();
      await page.waitForURL(url => url.pathname === list && url.searchParams.get("pilih") === f.id);
    }
    const activate = page.getByRole("button", { name: "Aktifkan daftar ulang", exact: true });
    await openPanel(ready);
    await page.getByText(/Minta keluarga membuka kembali formulir daftar ulang/).waitFor();
    assert.equal(await activate.count(), 0, "Isian lama tanpa grup harus dilengkapi keluarga.");
    await staff.grantPermissions(["clipboard-read", "clipboard-write"], { origin: app.origin });
    await page.getByRole("link", { name: "Buka detail untuk membagikan tautan formulir" }).click();
    await page.getByRole("button", { name: "Salin tautan keluarga" }).click();
    await page.getByText("Tautan keluarga tersalin.", { exact: true }).waitFor();
    const link = new URL(await page.evaluate(() => navigator.clipboard.readText()));
    assert.equal(link.origin, app.origin);
    assert.equal(link.pathname, "/daftar-ulang/" + ready.token);
    await page.goto(list);
    await openPanel(ready);

    const form = await family.newPage();
    const choice = (prefix: string, groupId: string) => form.locator(`input[type="checkbox"][name="${prefix}.groupIds"][value="${groupId}"]`);
    const submit = form.getByRole("button", { name: "Kirim Daftar Ulang", exact: true });
    async function readDraft() {
      return (await db.query("SELECT data,filled_at FROM daftar_ulang WHERE registration_sk_id=$1", [ready.id])).rows[0];
    }
    const readyForm = link.href;
    const original = await readDraft();
    await form.goto(readyForm);
    const fatherGroups = form.getByRole("group").filter({ has: choice("s", groups.musik) });
    await fatherGroups.getByText("KTB Kelompok", { exact: true }).waitFor();
    await fatherGroups.getByText("KBK 1", { exact: true }).waitFor();
    const parentFixtureOrder = await fatherGroups.locator("label").filter({ hasText: tag }).allTextContents();
    assert.deepEqual(parentFixtureOrder.map(name => name.trim()), ["musik", "baca", "doa"].map(name => name + " " + tag));
    assert.equal(await fatherGroups.getByText("SK Anak Balita", { exact: true }).count(), 0);
    for (const prefix of ["s", "i", "a0", "a1"]) {
      assert.equal(await choice(prefix, groups.guru).count(), 0);
      assert.equal(await choice(prefix, groups.lanjutan).count(), 0);
      const forbidden = prefix.startsWith("a") ? [groups.musik, groups.doa, groups.baca] : [groups.seni, groups.renang, groups.lama];
      for (const id of forbidden) assert.equal(await choice(prefix, id).count(), 0);
    }
    assert.equal(await form.getByText("SK Guru-Online", { exact: true }).count(), 0);
    const address = form.locator('input[name="address"]');
    await address.fill("Alamat sintetis " + tag);
    await choice("s", groups.musik).check();
    await choice("s", groups.doa).check();
    await choice("i", groups.baca).check();
    await choice("a0", groups.seni).check();
    for (const [prefix, id] of [["s", groups.musik], ["s", groups.doa], ["i", groups.baca], ["a0", groups.seni]]) {
      assert.equal(await choice(prefix, id).isChecked(), true, "Pilihan lengkap sebelum submit: " + prefix);
    }
    await choice("s", groups.baca).check();
    await submit.click();
    await form.getByText(/Pilih satu KTB Kelompok untuk orang ini/).waitFor();
    await form.getByText(/Pilih setidaknya satu grup aktif/).last().waitFor();
    assert.deepEqual(await readDraft(), original);
    await choice("s", groups.baca).uncheck();
    assert.equal(await address.inputValue(), "Alamat sintetis " + tag);
    assert.equal(await choice("s", groups.doa).isChecked(), true);
    assert.deepEqual(await readDraft(), original, "Anak kedua belum memilih grup, seluruh data sebelumnya harus utuh.");
    await choice("a1", groups.lama).check();
    await submit.click();
    await form.waitForURL(url => url.pathname === "/terima-kasih");

    await form.goto(readyForm);
    assert.equal(await address.inputValue(), "Alamat sintetis " + tag);
    for (const [prefix, names] of Object.entries({ s: ["musik", "doa"], i: ["baca"], a0: ["seni"], a1: ["lama"] })) {
      for (const [name, id] of Object.entries(groups)) {
        const input = choice(prefix, id);
        if (await input.count()) assert.equal(await input.isChecked(), names.includes(name), `Pilihan tersimpan untuk ${prefix} / ${name}`);
        else assert.equal(names.includes(name), false);
      }
    }
    const previous = await readDraft();
    // The form still shows the selection that was valid before this catalog change.
    await db.query('UPDATE "group" SET group_type_id=$1 WHERE id=$2', [typeIds.get("KBK 1"), groups.lama]);
    await submit.click();
    await form.getByRole("alert").first().waitFor();
    assert.deepEqual(await readDraft(), previous, "Grup yang pindah ke tipe orang tua harus ditolak pada kiriman anak.");
    await db.query('UPDATE "group" SET group_type_id=$1 WHERE id=$2', [typeIds.get("SK Anak Balita"), groups.lama]);
    await form.goto(readyForm);
    await db.query('UPDATE "group" SET is_active=false WHERE id=$1', [groups.lama]);
    await submit.click();
    await form.getByRole("alert").first().waitFor();
    assert.deepEqual(await readDraft(), previous, "Pilihan yang sudah nonaktif tidak boleh disimpan.");
    await form.goto(readyForm);
    await choice("a1", groups.seni).check();
    await choice("a1", groups.renang).check();
    await submit.click();
    await form.waitForURL(url => url.pathname === "/terima-kasih");

    await page.reload();
    assert.equal(await page.locator("#aktivasi input[type=checkbox], #aktivasi select[multiple]").count(), 0);
    for (const name of ["musik", "doa", "baca", "seni", "renang"]) {
      await page.locator("#aktivasi").getByText(name + " " + tag, { exact: false }).first().waitFor();
    }
    await page.locator('select[name="reviewFamily"]').selectOption("new");
    const secondTab = await staff.newPage();
    await secondTab.goto(page.url());
    await secondTab.locator('select[name="reviewFamily"]').selectOption("new");
    await activate.click();
    await page.waitForURL(url => url.pathname === list && url.searchParams.get("pilih") === ready.id && url.searchParams.get("activation") === "ready");
    await page.getByText("Akses Member orang tua sudah siap.", { exact: true }).waitFor();
    await page.reload();
    assert.equal(await activate.count(), 0, "Aktivasi awal tidak ditawarkan lagi setelah muat ulang.");
    await secondTab.getByRole("button", { name: "Aktifkan daftar ulang", exact: true }).click();
    await secondTab.waitForURL(url => url.pathname === list && url.searchParams.get("activation") === "state");
    await secondTab.close();
    await form.goto(readyForm);
    await form.getByRole("heading", { name: "Daftar ulang sudah selesai" }).waitFor();

    const members = await db.query(`SELECT p.full_name AS name, u.id AS identity, a.id AS login,
      array_agg(pg.group_id ORDER BY pg.group_id) FILTER(WHERE pg.is_anggota AND pg.status='Aktif') AS groups,
      array_agg(pg.group_id ORDER BY pg.group_id) FILTER(WHERE pg.is_pendamping AND pg.auto_companion AND pg.status='Aktif') AS companions,
      count(pg.id)::int AS total
      FROM daftar_ulang d JOIN profile_family pf ON pf.family_id=d.family_id JOIN profile p ON p.id=pf.profile_id
      LEFT JOIN "user" u ON u.id=p.user_id LEFT JOIN auth_account a ON a.profile_id=p.id
      LEFT JOIN profile_group pg ON pg.profile_id=p.id
      WHERE d.registration_sk_id=$1 AND d.status='aktif' AND d.activated_by=$2 GROUP BY p.id,u.id,a.id`, [ready.id, actor]);
    assert.equal(members.rowCount, 4);
    const expected = [
      { name: ready.suami.fullName, groups: [groups.musik, groups.doa], parent: true },
      { name: ready.istri.fullName, groups: [groups.baca], parent: true },
      { name: ready.anak[0].fullName, groups: [groups.seni], parent: false },
      { name: ready.anak[1].fullName, groups: [groups.seni, groups.renang], parent: false },
    ];
    for (const person of expected) {
      const member = members.rows.find(row => row.name === person.name);
      assert.ok(member);
      assert.equal(!!member.identity, person.parent);
      assert.equal(!!member.login, person.parent);
      assert.equal(member.total, person.groups.length + (person.parent ? 2 : 0));
      assert.deepEqual(member.companions ?? [], person.parent ? [groups.seni, groups.renang].sort() : []);
      assert.deepEqual(member.groups, person.groups.sort());
    }

    await form.goto("/daftar-ulang/" + conflict.token);
    for (const prefix of ["s", "i"]) await choice(prefix, groups.baca).check();
    for (const prefix of ["a0", "a1"]) await choice(prefix, groups.seni).check();
    await submit.click();
    await form.waitForURL(url => url.pathname === "/terima-kasih");
    await page.reload();
    await openPanel(conflict);
    await page.locator('select[name="reviewFamily"]').selectOption("new");
    await activate.click();
    await page.waitForURL(url => url.pathname === list && url.searchParams.get("activation") === "shared-email");
    await page.getByText(/Ayah dan ibu menggunakan email yang sama/).waitFor();
    const rejected = await db.query("SELECT status, family_id FROM daftar_ulang WHERE registration_sk_id=$1", [conflict.id]);
    assert.deepEqual(rejected.rows, [{ status: "terisi", family_id: null }]);
    assert.equal((await db.query("SELECT id FROM auth_account WHERE email=$1", [conflict.suami.email])).rowCount, 0);
    await page.locator('select[name="reviewFamily"]').selectOption("new");
    await db.query("UPDATE auth_account SET roles='[]' WHERE id=$1", [actor]);
    await activate.click();
    await page.waitForURL(url => url.pathname === "/masuk/admin" && url.searchParams.get("e") === "akses");
    assert.equal((await db.query("SELECT status FROM daftar_ulang WHERE registration_sk_id=$1", [conflict.id])).rows[0].status, "terisi");
  } finally {
    await Promise.all([staff.close(), family.close()]);
    await db.query("DELETE FROM registration_sk WHERE id=ANY($1::uuid[])", [fixtures.map(f => f.id)]);
    await db.query("DELETE FROM profile_group WHERE group_id=ANY($1::uuid[])", [Object.values(groups)]);
    await db.query("DELETE FROM profile_family WHERE profile_id IN (SELECT id FROM profile WHERE full_name=ANY($1::text[]))", [profileNames]);
    await db.query("DELETE FROM auth_account WHERE email=ANY($1::text[])", [[email, ...parentEmails]]);
    await db.query("DELETE FROM profile WHERE full_name=ANY($1::text[])", [profileNames]);
    await db.query('DELETE FROM "user" WHERE email=ANY($1::text[])', [parentEmails]);
    await db.query("DELETE FROM family WHERE family_name=ANY($1::text[])", [fixtures.map(f => f.suami.fullName + " - " + f.istri.fullName)]);
    await db.query('DELETE FROM "group" WHERE id=ANY($1::uuid[])', [Object.values(groups)]);
    await db.query("DELETE FROM login_limit WHERE email=$1", [email]);
  }
});
