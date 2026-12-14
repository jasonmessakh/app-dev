import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { chromium, type BrowserContext } from "playwright-core";
import { Pool } from "pg";
import JSZip from "jszip";
import { requireTestDatabase, localHosts } from "../family/test-database";

const balita = "9d34d017-c04f-4d81-b670-d7ab6d2068cd";
const kecil = "bd5ba3eb-9315-4d77-9e55-f34e6cf6602c";

test("Grup yang naik kelas memakai aturan baru, riwayat keluarga dan ekspor tetap dapat dibaca", { timeout: 120_000 }, async t => {
  const app = new URL(process.env.SK_TEST_APP_URL ?? "http://localhost:3000");
  assert.ok(localHosts.has(app.hostname) && ["http:", "https:"].includes(app.protocol) && !app.username && !app.password);
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  t.after(() => db.end());
  await requireTestDatabase(db);
  const browser = await chromium.launch({ executablePath: process.env.SK_TEST_CHROMIUM });
  t.after(() => browser.close());
  const admin = await browser.newContext({ baseURL: app.origin, viewport: { width: 1280, height: 850 } });
  const leader = await browser.newContext({ baseURL: app.origin, viewport: { width: 390, height: 844 } });
  const adminId = randomUUID(), teacher = randomUUID(), child = randomUUID(), father = randomUUID();
  const family = randomUUID(), group = randomUUID(), title = "Kelas uji " + group.slice(0, 8);

  async function signIn(context: BrowserContext, accountId: string, role: string, profileId: string | null) {
    const token = randomBytes(32).toString("hex");
    await db.query(`INSERT INTO auth_account(id,email,name,password_hash,roles,profile_id)
      VALUES($1,$2,'Akun uji', $3,$4,$5)`, [accountId,accountId+"@example.invalid",randomBytes(32).toString("hex"),JSON.stringify([role]),profileId]);
    await db.query("INSERT INTO auth_session(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '15 minutes')",
      [createHash("sha256").update(token).digest("hex"),accountId]);
    await context.addCookies([
      { name:"eunike_session", value:token, url:app.origin, httpOnly:true },
      { name:"eunike_portal", value:role === "admin" ? "admin" : "member", url:app.origin, httpOnly:true },
    ]);
  }

  try {
    assert.equal((await db.query("SELECT id FROM group_type WHERE id=ANY($1::uuid[])", [[balita,kecil]])).rowCount, 2,
      "Impor master grup pada database uji lebih dahulu.");
    await db.query(`INSERT INTO profile(id,full_name,is_role_child) VALUES($1,'Guru Uji',false),($2,'Anak Uji',true),($3,'Ayah Uji',false)`,[teacher,child,father]);
    await db.query("INSERT INTO family(id) VALUES($1)",[family]);
    await db.query("INSERT INTO profile_family(profile_id,family_id,family_role_name) VALUES($1,$3,'Anak'),($2,$3,'Ayah')",[child,father,family]);
    await db.query('INSERT INTO "group"(id,group_name,group_type_id,is_active) VALUES($1,$2,$3,true)',[group,title,balita]);
    await db.query(`INSERT INTO profile_group(profile_id,group_id,status,is_anggota,is_pengurus,is_pendamping,auto_companion) VALUES
      ($1,$4,'Aktif',true,true,false,false),($2,$4,'Aktif',true,false,false,false),($3,$4,'Aktif',false,false,true,true)`,[teacher,child,father,group]);
    await signIn(admin, adminId, "admin", null);
    await signIn(leader, teacher, "anggota", teacher);
    const mobile = await leader.newPage(), desktop = await admin.newPage();
    const home = "/portal/absensi-anggota?grup=" + group;
    const sessionPath = /^\/portal\/absensi-anggota\/[0-9a-f-]{36}$/;
    await mobile.goto(home);
    await mobile.getByRole("button", { name: "Mulai absensi" }).click();
    await mobile.waitForURL(url => sessionPath.test(url.pathname));
    const first = new URL(mobile.url()).pathname;
    const optionalGuest = mobile.getByLabel(/Nama pendamping lain/);
    assert.equal(await optionalGuest.count(),0);
    await mobile.getByRole("group", {name:/Anak.*Anak Uji/}).getByRole("button",{name:"Hadir",exact:true}).click();
    await optionalGuest.fill("Tamu Uji");
    await mobile.getByRole("button",{name:"Simpan absensi"}).click();
    await mobile.waitForURL(url => url.searchParams.get("hasil")==="ringkasan");

    await desktop.goto("/admin/group/"+group);
    await desktop.getByText("Pengaturan grup",{exact:true}).click();
    const edit = desktop.locator("form").filter({has:desktop.getByRole("button",{name:"Simpan grup",exact:true})});
    await edit.locator('select[name="typeId"]').selectOption(kecil);
    await edit.getByRole("button",{name:"Simpan grup",exact:true}).click();
    await edit.getByRole("status").waitFor();

    await mobile.goto(home);
    await mobile.getByRole("button",{name:"Buat pertemuan tambahan"}).click();
    await mobile.getByRole("button",{name:/Ya, buat sesi ke-2/}).click();
    await mobile.waitForURL(url => sessionPath.test(url.pathname) && url.pathname!==first);
    const second = new URL(mobile.url()).pathname;
    await mobile.getByText("Anak Uji",{exact:true}).waitFor();
    assert.equal(await mobile.getByText(/Ayah Uji/).count(),0);
    assert.equal(await optionalGuest.count(),0);
    await mobile.getByText("Guru Uji",{exact:true}).waitFor();

    await mobile.goto(first);
    await optionalGuest.waitFor();
    assert.equal(await optionalGuest.inputValue(),"Tamu Uji");
    await mobile.getByRole("group",{name:/Ayah.*Ayah Uji/}).waitFor();
    await desktop.goto("/admin/absensi-anggota?group="+group);
    await desktop.getByText(title+" — Guru",{exact:true}).waitFor();
    await desktop.getByText(title+" — Anak",{exact:true}).waitFor();
    await desktop.getByText("Tamu Uji",{exact:true}).waitFor();
    const file = desktop.waitForEvent("download");
    await desktop.getByRole("button",{name:"Ekspor Excel"}).click();
    const stream = await (await file).createReadStream(); assert.ok(stream);
    const bytes: Buffer[] = [];
    for await (const chunk of stream) bytes.push(Buffer.from(chunk));
    const book = await JSZip.loadAsync(Buffer.concat(bytes));
    const sheets = Object.keys(book.files).filter(path=>/^xl\/worksheets\/sheet\d+\.xml$/.test(path));
    const values = await Promise.all(sheets.map(path=>book.file(path)!.async("string")));
    assert.ok(values.some(sheet=>sheet.includes("Ayah Uji") && sheet.includes("Tamu Uji")));
    const saved = await db.query(`SELECT id,policy_snapshot->>'trackCompanions' AS family FROM absensi_sesi
      WHERE group_id=$1 ORDER BY sesi_ke_hari_ini`,[group]);
    assert.deepEqual(saved.rows,[{id:first.split("/").at(-1),family:"true"},{id:second.split("/").at(-1),family:"false"}]);
    // The teacher can record for the assigned group but cannot load the Admin report.
    await leader.addCookies([{ name:"eunike_portal", value:"admin", url:app.origin, httpOnly:true }]);
    await mobile.goto("/admin/absensi-anggota?group="+group);
    assert.ok(new URL(mobile.url()).pathname.startsWith("/masuk/"));
  } finally {
    const sessions = "SELECT id FROM absensi_sesi WHERE group_id=$1";
    await db.query("DELETE FROM audit_log WHERE actor_id=ANY($1::uuid[])",[[teacher,adminId]]);
    for (const table of ["absensi_guest","absensi_family_link","absensi"]) {
      await db.query("DELETE FROM "+table+" WHERE sesi_id IN ("+sessions+")",[group]);
    }
    await db.query("DELETE FROM absensi_sesi WHERE group_id=$1",[group]);
    await db.query("DELETE FROM group_history WHERE group_id=$1",[group]);
    await db.query("DELETE FROM profile_group WHERE group_id=$1",[group]);
    await db.query('DELETE FROM "group" WHERE id=$1',[group]);
    await db.query("DELETE FROM profile_family WHERE family_id=$1",[family]);
    await db.query("DELETE FROM family WHERE id=$1",[family]);
    await db.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])",[[adminId,teacher]]);
    await db.query("DELETE FROM profile WHERE id=ANY($1::uuid[])",[[teacher,child,father]]);
  }
});
