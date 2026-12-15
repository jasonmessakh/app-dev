import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Client } from "pg";
import { chromium, type Page } from "playwright-core";
import { hashPassword } from "../../src/lib/password";

const home = "/portal/pendaftaran-anak";
const local = new Set(["127.0.0.1", "localhost", "[::1]"]);
const database = URL.parse(process.env.DATABASE_URL ?? "");
const app = URL.parse(process.env.SK_TEST_APP_URL ?? "");
assert.ok(database && ["postgres:", "postgresql:"].includes(database.protocol) &&
  local.has(database.hostname) && /^\/[\w-]+_test$/.test(database.pathname), "Gunakan basis data lokal berakhiran _test.");
assert.ok(app && ["http:", "https:"].includes(app.protocol) && local.has(app.hostname) &&
  !app.username && !app.password, "Gunakan aplikasi uji lokal.");

async function login(page: Page, email: string, password: string, admin = false) {
  await page.goto(admin ? "/masuk/admin" : "/masuk/member");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await page.waitForURL(u => u.pathname === (admin ? "/admin/home" : "/portal"));
}

// Complete the current published definition, including optional sibling rows explicitly supplied by the test.
async function fillSteps(page: Page, overrides: Record<string, string> = {}) {
  for (let i = 0; i < 40; i++) {
    const part = page.locator("[data-step]:visible");
    await part.waitFor();
    const fields = await part.locator("input,textarea,select").evaluateAll(nodes => nodes.map(n => {
      const field = n as HTMLInputElement;
      return { name: field.name, type: field.type, required: field.required, value: field.value,
        checked: field.checked, locked: field.readOnly };
    }));
    const done = new Set<string>();
    for (const f of fields) {
      const desired = overrides[f.name];
      if ((!f.required && !desired) || done.has(f.name) || f.locked) continue;
      done.add(f.name);
      const field = part.locator(`[name="${f.name}"]`);
      if (f.type === "radio" || f.type === "checkbox") {
        if (desired) await part.locator(`[name="${f.name}"][value="${desired}"]`).check();
        else if (!fields.some(g => g.name === f.name && g.checked)) await field.first().check();
      } else if (f.type === "select-one") {
        if (desired || !f.value) await field.selectOption(desired ?? { index: 1 });
      } else if (desired || !f.value) {
        const defaults: Record<string, string> = { tel: "6281200000000", date: "1999-01-30", number: "32", email: "uji@example.invalid" };
        await field.fill(desired ?? defaults[f.type] ?? "Isian sintetis");
      }
    }
    const next = page.getByRole("button", { name: "Lanjut", exact: true });
    if (!await next.count()) return;
    await next.click();
    await page.locator(`[data-step="${i + 1}"]`).waitFor({ state: "visible" });
  }
  assert.fail("Formulir tidak selesai");
}
const submit = (page: Page) => page.getByRole("button", { name: "Kirim", exact: true }).click();
const returned = (page: Page) => page.waitForURL(url => url.pathname === home && url.search === "");
async function fits(page: Page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
}

test("Satu pengaju per periode, dua anak, pasangan hanya memantau dan BPE mengaktifkan tanpa membuat akun", { timeout: 180_000 }, async t => {
  const db = new Client({ connectionString: database!.href });
  await db.connect();
  t.after(() => db.end());
  assert.equal((await db.query("SELECT current_database() AS name")).rows[0].name, database!.pathname.slice(1));
  const browser = await chromium.launch({ executablePath: process.env.SK_TEST_CHROMIUM });
  t.after(() => browser.close());
  const tag = randomUUID(), period = randomUUID(), family = randomUUID(), outside = randomUUID(), adultGroup = randomUUID();
  const emails = ["ayah", "ibu", "lain", "bpe", "pewawancara"].map(r => r + "-" + tag + "@example.invalid");
  const profileIds = [randomUUID(), randomUUID(), randomUUID()];
  const password = randomBytes(24).toString("base64url");
  const accountIds = emails.map(() => randomUUID());
  const people = ["Ayah", "Ibu", "Lain"].map(r => r + " Uji " + tag.slice(0, 8));
  const kids = ["Adik", "Kembar", "Kakak"].map(n => n + " " + tag.slice(0, 8));
  const group = (await db.query(`SELECT g.id FROM "group" g JOIN group_attendance_policy pol ON pol.group_id=g.id
    WHERE g.group_type_id='9d34d017-c04f-4d81-b670-d7ab6d2068cd' AND g.is_active AND pol.track_companions LIMIT 1`)).rows[0];
  assert.ok(group, "Impor master grup dan gunakan kebijakan awal Balita di basis data pengujian.");
  const mobile = async () => (await browser.newContext({ baseURL: app!.origin, viewport: {width: 360, height: 800}, isMobile: true, hasTouch: true })).newPage();
  const dad = await mobile(), mom = await mobile(), other = await mobile(), guest = await mobile();
  const interviewer = await mobile();
  const bpe = await browser.newPage({ baseURL: app!.origin });
  for (const page of [dad, mom, other, guest, bpe, interviewer]) page.setDefaultTimeout(10_000);
  try {
    await db.query("INSERT INTO setting(id,category,label,is_active) VALUES($1,'periode_sk',$2,true)", [period, "Uji " + tag]);
    await db.query("INSERT INTO family(id,family_name,marriage_date,family_address) VALUES($1,$2,'2010-02-12','Kota Uji'),($3,'Lain',NULL,'Kota Lain')",
      [family, "Keluarga " + tag.slice(0, 8), outside]);
    for (let i = 0; i < 3; i++) {
      await db.query(`INSERT INTO profile(id,full_name,profile_email,profile_hp,birthday,is_member)
        VALUES($1,$2,$3,'6281211111122','1990-01-30',true)`, [profileIds[i], people[i], emails[i]]);
      await db.query("INSERT INTO profile_family(profile_id,family_id,family_role_name) VALUES($1,$2,$3)",
        [profileIds[i], i === 2 ? outside : family, i === 1 ? "Ibu" : "Ayah"]);
    }
    await db.query(`INSERT INTO "group"(id,group_name,group_type_id,is_active) VALUES($1,$2,'ffe8e24c-d752-4cba-8a2f-0e3c4b126797',true)`, [adultGroup, tag]);
    await db.query("INSERT INTO profile_group(profile_id,group_id,is_anggota,status) VALUES($1,$2,true,'Aktif')", [profileIds[0], adultGroup]);
    for (let i = 0; i < 5; i++) {
      await db.query("INSERT INTO auth_account(id,email,name,password_hash,roles,profile_id) VALUES($1,$2,$3,$4,$5,$6)",
        [accountIds[i], emails[i], people[i] ?? (i === 3 ? "BPE Uji" : "Pewawancara Uji"), hashPassword(password), JSON.stringify(i === 3 ? ["karyawan"] : i === 4 ? ["interviewer"] : ["anggota"]), profileIds[i] ?? null]);
    }
    const accounts = async () => (await db.query(`SELECT id,profile_id,password_hash,must_change_password,roles FROM auth_account
      WHERE profile_id IN (SELECT profile_id FROM profile_family WHERE family_id=$1) ORDER BY id`, [family])).rows;
    const original = await accounts();
    await Promise.all([dad, mom, other, bpe, interviewer].map((p, i) => login(p, emails[i], password, i === 3)));
    const start = async (page: Page) => {
      await page.getByRole("link", {name: "Pendaftaran Anak", exact: true}).click();
      await page.locator(`a[href="${home}?mulai=${period}"]`).click();
      await page.locator('input[name="namaAyah"]').waitFor();
      assert.ok(await page.locator('input[name="namaAyah"]').getAttribute("readonly") !== null);
      await fillSteps(page, {namaAnak: kids[0], tglLahirAnak:"2017-01-30"});
    };
    await Promise.all([start(dad), start(mom)]);
    await Promise.all([submit(dad), submit(mom)]);
    await Promise.race([returned(dad), returned(mom)]);
    const vm = (await db.query("SELECT id,owner_profile_id FROM visi_misi WHERE family_id=$1 AND period_id=$2", [family, period])).rows;
    assert.equal(vm.length, 1);
    const index = profileIds.indexOf(vm[0].owner_profile_id);
    assert.ok(index === 0 || index === 1);
    const owner = [dad, mom][index], spouse = [mom, dad][index];
    await spouse.getByText(/sudah mengajukan pendaftaran/).waitFor();
    await spouse.goto(home);
    await spouse.getByText(/Hanya pengaju/).waitFor();
    await fits(spouse);
    assert.equal(await spouse.getByRole("link", {name: "Lanjutkan pendaftaran"}).count(), 0);
    const registrationPath = home + "?daftar=" + vm[0].id;
    for (const viewer of [spouse, other]) {
      await viewer.goto(registrationPath);
      await viewer.getByText(/Formulir ini tidak tersedia/).waitFor();
      assert.equal(await viewer.locator('[name="keputusan"]').count(), 0);
    }
    assert.ok(!(await other.locator("body").innerText()).includes(kids[0]));
    await guest.goto("/pendaftaran?vm=" + vm[0].id);
    assert.equal(await guest.locator('[name="keputusan"]').count(), 0);
    await owner.getByRole("link", {name: "Lanjutkan pendaftaran"}).click();
    await owner.locator('[name="periode"]').waitFor();
    assert.equal(await owner.locator('[name="periode"]').inputValue(), period);
    const otherTab = await owner.context().newPage();
    await otherTab.goto(registrationPath);
    const answers = {keputusan:"lanjutkan proses pendaftaran", payment:"Belum", anak1Daftar:"Ya",
      anak2Nama:kids[1], anak2Gender:"Perempuan", anak2Lahir:"2017-01-30", anak2Daftar:"Ya",
      anak3Nama:kids[2], anak3Lahir:"2010-05-12", anak3Gender:"Laki-laki", anak3Daftar:"Tidak"};
    await Promise.all([fillSteps(owner, answers),fillSteps(otherTab, answers)]);
    await Promise.all([submit(owner),submit(otherTab)]);
    await Promise.race([returned(owner),returned(otherTab)]);
    const winner = new URL(owner.url()).search === "" ? owner : otherTab;
    const duplicate = winner === owner ? otherTab : owner;
    await duplicate.getByText(/Pengajuan tidak tersedia/).waitFor();
    if (winner === otherTab) await owner.goto(home);
    await otherTab.close();
    const rows = (await db.query("SELECT id, is_member FROM registration_sk WHERE visi_misi_id=$1", [vm[0].id])).rows;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].is_member, true);
    const reg = rows[0].id;
    const children = (await db.query("SELECT is_register FROM registration_sk_children WHERE registration_sk_id=$1 ORDER BY no_child", [reg])).rows;
    assert.deepEqual(children.map(r => r.is_register), [true, true, false]);
    await owner.getByText(kids[1], {exact: true}).waitFor();
    assert.equal(await owner.getByText(kids[2], {exact: true}).count(), 0);
    const detail = "/admin/pendaftaran/" + reg;
    const parents = (await db.query("SELECT id,parents_role FROM registration_sk_parents WHERE registration_sk_id=$1", [reg])).rows;
    assert.equal(parents.length, 2);
    for (const person of parents) {
      const recipient = person.parents_role === "suami" ? dad : mom;
      const path = home + "?individu=" + person.id;
      await (recipient === mom ? dad : mom).goto(path);
      assert.equal(await (recipient === mom ? dad : mom).locator('input[name="birthday"]').count(), 0);
      await recipient.goto(path);
      await fillSteps(recipient);
      await submit(recipient);
      await returned(recipient);
    }
    const refs = (await db.query("SELECT token FROM registration_sk_reference WHERE registration_sk_id=$1", [reg])).rows;
    assert.equal(refs.length, 2);
    for (const ref of refs) {
      await guest.goto("/isi/" + ref.token);
      await fillSteps(guest);
      await submit(guest);
      await guest.waitForURL(u => u.pathname === "/terima-kasih");
    }
    await owner.goto(home);
    await owner.getByText("Menunggu jadwal wawancara").first().waitFor();
    await bpe.goto(detail);
    await bpe.locator('select[name="interviewerId"]').selectOption(accountIds[4]);
    await bpe.locator('[name="scheduledAt"]').fill("2027-01-15T10:30");
    await bpe.locator('[name="location"]').fill("Ruang uji");
    await bpe.getByRole("button", { name:"Jadwalkan",exact:true }).click();
    await bpe.getByRole("button", { name:"Batalkan",exact:true }).waitFor();
    const [interview] = (await db.query("SELECT id FROM interview_schedule WHERE registration_sk_id=$1", [reg])).rows;
    await spouse.goto(home);
    await spouse.getByText("Wawancara terjadwal").first().waitFor();
    await interviewer.goto("/wawancara/" + interview.id);
    await interviewer.locator('textarea[name="notes"]').fill("Catatan internal " + tag);
    await interviewer.locator('[name="recommendation"][value="direkomendasikan"]').check();
    await interviewer.locator('[name="selesai"]').check();
    const saved = interviewer.waitForResponse(r => r.request().method() === "POST" && r.url().includes("/wawancara/"));
    await interviewer.getByRole("button", { name:"Simpan",exact:true }).click();
    assert.ok((await saved).ok());
    await spouse.goto(home);
    await spouse.getByText("Menunggu keputusan BPE").first().waitFor();
    assert.ok(!(await spouse.locator("body").innerText()).includes("Catatan internal " + tag));
    await bpe.setViewportSize({width: 390, height: 844});
    await fits(bpe);
    await bpe.getByRole("button", {name:"Terima",exact:true}).click();
    await bpe.getByRole("button", {name:"Buat form daftar ulang"}).click();
    await bpe.getByText("Menunggu keluarga mengisi formulir daftar ulang.").waitFor();
    await spouse.goto(home + "?ulang=" + reg);
    await spouse.getByText(/Formulir ini tidak tersedia/).waitFor();
    assert.equal(await spouse.locator('[name="a0.fullName"]').count(), 0);
    await owner.goto(home);
    await owner.getByRole("link", {name:"Isi daftar ulang"}).click();
    await owner.locator('[name="a0.fullName"]').waitFor();
    assert.equal(await owner.locator('[name="s.groupIds"], [name="i.groupIds"], [name="a2.fullName"]').count(), 0);
    for (let i = 0; i < 2; i++) {
      assert.equal(await owner.locator(`[name="a${i}.fullName"]`).inputValue(), kids[i]);
      await owner.locator(`input[name="a${i}.groupIds"][value="${group.id}"]`).check();
    }
    await fits(owner);
    await owner.getByRole("button", {name:"Kirim Daftar Ulang"}).click();
    await returned(owner);
    await bpe.reload();
    assert.equal(await bpe.locator('select[name="reviewFamily"]').count(), 0);
    await bpe.getByRole("button", {name: "Aktifkan daftar ulang"}).click();
    await bpe.getByText(/Pendaftaran SK selesai/).waitFor();
    assert.equal(await bpe.locator('[value="provision-active"]').count(), 0);
    assert.deepEqual(await accounts(), original);
    const active = (await db.query("SELECT family_id,status FROM daftar_ulang WHERE registration_sk_id=$1", [reg])).rows;
    assert.deepEqual(active, [{family_id:family,status:"aktif"}]);
    const profiles = (await db.query(`SELECT p.full_name,p.user_id,pg.is_pendamping,pg.auto_companion,pg.is_anggota
      FROM profile_family pf JOIN profile p ON p.id=pf.profile_id JOIN profile_group pg ON pg.profile_id=p.id
      WHERE pf.family_id=$1 AND pg.group_id=$2`, [family,group.id])).rows;
    assert.equal(profiles.length, 4);
    for (const name of kids.slice(0, 2)) {
      const row = profiles.find(p => p.full_name === name);
      assert.ok(row?.is_anggota && !row.user_id);
    }
    for (const name of people.slice(0, 2)) {
      const row = profiles.find(p => p.full_name === name);
      assert.ok(row?.auto_companion && row.is_pendamping && !row.is_anggota);
    }
    assert.equal((await db.query("SELECT 1 FROM profile_group WHERE profile_id=$1 AND group_id=$2 AND is_anggota", [profileIds[0], adultGroup])).rowCount, 1);
    await spouse.goto(home);
    await spouse.getByText("Aktif", {exact:true}).first().waitFor();
    assert.equal(await spouse.getByText("Aktif", {exact:true}).count(), 2);
    assert.equal(await spouse.locator(`a[href="${home}?mulai=${period}"]`).count(), 0);
  } finally {
    // Delete only the synthetic records owned by this invocation.
    const regs = (await db.query(`SELECT r.id FROM registration_sk r JOIN visi_misi v ON v.id=r.visi_misi_id WHERE v.family_id=$1`, [family])).rows.map(r => r.id);
    await db.query(`DELETE FROM form_response WHERE subject_id IN (
      SELECT id FROM visi_misi WHERE family_id=$1 UNION ALL SELECT id FROM registration_sk WHERE id=ANY($2::uuid[])
      UNION ALL SELECT id FROM registration_sk_parents WHERE registration_sk_id=ANY($2::uuid[])
      UNION ALL SELECT id FROM registration_sk_reference WHERE registration_sk_id=ANY($2::uuid[]))`, [family, regs]);
    await db.query("DELETE FROM registration_sk WHERE id=ANY($1::uuid[])", [regs]);
    await db.query("DELETE FROM visi_misi WHERE family_id=$1", [family]);
    await db.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])", [accountIds]);
    await db.query("DELETE FROM login_limit WHERE email=ANY($1::text[])", [emails]);
    const ids = (await db.query("SELECT profile_id FROM profile_family WHERE family_id=ANY($1::uuid[])", [[family,outside]])).rows.map(r => r.profile_id);
    await db.query("DELETE FROM profile_group WHERE profile_id=ANY($1::uuid[])", [ids]);
    await db.query("DELETE FROM profile_family WHERE family_id=ANY($1::uuid[])", [[family, outside]]);
    await db.query("DELETE FROM profile WHERE id=ANY($1::uuid[])", [ids]);
    await db.query("DELETE FROM family WHERE id=ANY($1::uuid[])", [[family, outside]]);
    await db.query('DELETE FROM "group" WHERE id=$1', [adultGroup]);
    await db.query("DELETE FROM setting WHERE id=$1", [period]);
  }
});

test("Keluarga baru dengan ibu saja mendapat satu akun dan wajib mengganti sandi awal", {timeout: 90_000}, async t => {
  const db = new Client({connectionString: database!.href});
  await db.connect();
  t.after(() => db.end());
  assert.equal((await db.query("SELECT current_database() AS name")).rows[0].name, database!.pathname.slice(1));
  const browser = await chromium.launch({executablePath: process.env.SK_TEST_CHROMIUM});
  t.after(() => browser.close());
  const family = await browser.newPage({baseURL: app!.origin, viewport: {width: 390, height: 844},isMobile:true});
  const staff = await browser.newPage({baseURL: app!.origin});
  family.setDefaultTimeout(10_000);
  staff.setDefaultTimeout(10_000);
  const tag = randomUUID(), period = randomUUID(), name = "Ibu " + tag, child = "Anak " + tag.slice(0, 10);
  const email = tag + "@example.invalid", staffEmail = "admin-" + email;
  const password = randomBytes(24).toString("base64url");
  try {
    await db.query("INSERT INTO auth_account(email,name,password_hash,roles) VALUES($1,'BPE Uji',$2,$3)",
      [staffEmail,hashPassword(password),JSON.stringify(["karyawan"])]);
    await db.query("INSERT INTO setting(id,category,label,is_active) VALUES($1,'periode_sk',$2,true)",[period,"Periode " + tag]);
    await login(staff,staffEmail,password,true);
    await family.goto("/visi-misi");
    await family.getByRole("link", {name:"Ibu saja"}).click();
    await family.waitForURL(url => url.searchParams.get("orang") === "ibu");
    await family.locator('input[name="orang"][value="ibu"]').waitFor({state:"attached"});
    assert.equal(await family.locator('[name="namaAyah"],[name="tglAnniversary"]').count(),0);
    await fillSteps(family,{namaIbu:name,emailIbu:email,tglLahirIbu:"1999-01-30",namaAnak:child,tglLahirAnak:"2015-06-08"});
    await submit(family);
    await family.waitForURL(u => u.pathname === "/terima-kasih");
    const [vm] = (await db.query("SELECT id, family_id, tgl_lahir_ayah FROM visi_misi WHERE email_ibu=$1", [email])).rows;
    assert.ok(vm && !vm.family_id && !vm.tgl_lahir_ayah);
    await family.goto("/pendaftaran?vm=" + vm.id);
    assert.equal(await family.locator('[name="fullNameHusband"]').count(),0);
    await fillSteps(family,{periode:period,keputusan:"lanjutkan proses pendaftaran",payment:"Belum",anak1Daftar:"Ya"});
    await submit(family);
    await family.waitForURL(u => u.pathname === "/terima-kasih");
    const [reg] = (await db.query("SELECT id FROM registration_sk WHERE visi_misi_id=$1",[vm.id])).rows;
    assert.deepEqual((await db.query("SELECT parents_role FROM registration_sk_parents WHERE registration_sk_id=$1", [reg.id])).rows, [{parents_role:"istri"}]);
    await staff.goto("/admin/pendaftaran/" + reg.id);
    await staff.getByRole("button",{name:"Terima",exact:true}).click();
    await staff.getByRole("button",{name:"Buat form daftar ulang"}).click();
    await staff.getByText("Menunggu keluarga mengisi formulir daftar ulang.").waitFor();
    const [du] = (await db.query("SELECT token FROM daftar_ulang WHERE registration_sk_id=$1",[reg.id])).rows;
    await family.goto("/daftar-ulang/" + du.token);
    assert.equal(await family.locator('[name="s.fullName"],[name="marriageDate"]').count(),0);
    await family.locator('input[name="i.groupIds"]').first().check();
    await family.locator('input[name="a0.groupIds"]').first().check();
    await family.getByRole("button",{name:"Kirim Daftar Ulang"}).click();
    await family.waitForURL(u => u.pathname === "/terima-kasih");
    await staff.reload();
    await staff.locator('select[name="reviewFamily"]').selectOption("new");
    await staff.getByRole("button",{name:"Aktifkan daftar ulang"}).click();
    await staff.getByText(/Pendaftaran SK selesai/).waitFor();
    const roles = (await db.query(`SELECT pf.family_role_name AS role, a.must_change_password AS change
      FROM daftar_ulang d JOIN profile_family pf ON pf.family_id=d.family_id LEFT JOIN auth_account a ON a.profile_id=pf.profile_id
      WHERE d.registration_sk_id=$1 ORDER BY pf.family_role_name`,[reg.id])).rows;
    assert.deepEqual(roles,[{role:"Anak",change:null},{role:"Ibu",change:true}]);
    await family.goto("/masuk/member");
    await family.locator('input[name="email"]').fill(email);
    await family.locator('input[type="password"]').fill("01-30-1999");
    await family.getByRole("button",{name:"Masuk",exact:true}).click();
    await family.waitForURL(u => u.pathname === "/password");
    await family.goto(home);
    await family.waitForURL(u => u.pathname === "/password");
    const changed = randomBytes(20).toString("hex");
    await family.locator('[name="old"]').fill("01-30-1999");
    await family.locator('[name="password"]').fill(changed);
    await family.locator('[name="confirm"]').fill(changed);
    await family.getByRole("button",{name:"Simpan dan masuk ulang"}).click();
    await family.waitForURL(u => u.pathname.startsWith("/masuk/"));
    await db.query("UPDATE setting SET label=$2 WHERE id=$1",[period,"Nama baru " + tag]);
    await login(family,email,changed);
    await family.goto(home);
    await family.getByText(child,{exact:true}).waitFor();
    await family.getByText("Aktif",{exact:true}).waitFor();
    assert.equal(await family.locator(`a[href="${home}?mulai=${period}"]`).count(),0);
  } finally {
    const records = (await db.query(`SELECT v.id AS vm, r.id AS reg FROM visi_misi v LEFT JOIN registration_sk r ON r.visi_misi_id=v.id WHERE v.email_ibu=$1`,[email])).rows;
    for (const {vm,reg} of records) {
      await db.query("DELETE FROM form_response WHERE subject_id IN ($1,$2)",[vm,reg]);
      await db.query("DELETE FROM registration_sk WHERE id=$1",[reg]);
      await db.query("DELETE FROM visi_misi WHERE id=$1",[vm]);
    }
    await db.query("DELETE FROM auth_account WHERE email=ANY($1::text[])",[[staffEmail,email]]);
    await db.query("DELETE FROM login_limit WHERE email=ANY($1::text[])",[[staffEmail,email]]);
    await db.query("DELETE FROM profile_group WHERE profile_id IN (SELECT id FROM profile WHERE full_name=ANY($1::text[]))", [[name,child]]);
    await db.query("DELETE FROM profile_family WHERE profile_id IN (SELECT id FROM profile WHERE full_name=ANY($1::text[]))", [[name,child]]);
    await db.query("DELETE FROM profile WHERE full_name=ANY($1::text[])", [[name,child]]);
    await db.query("DELETE FROM family WHERE family_name=$1",[name]);
    await db.query("DELETE FROM setting WHERE id=$1",[period]);
    await db.query('DELETE FROM "user" WHERE email=$1',[email]);
  }
});
