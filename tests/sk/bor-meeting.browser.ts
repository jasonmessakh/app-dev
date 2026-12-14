import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import { chromium, type BrowserContext } from "playwright-core";
import { Pool } from "pg";
import { localHosts, requireTestDatabase } from "../family/test-database";

test("Admin memilih dua relasi BOR, petugas mencatat satu grup asal dan tidak dapat membuka kelas lain", {timeout:120_000}, async t => {
  const app = new URL(process.env.SK_TEST_APP_URL ?? "http://localhost:3000");
  assert.ok(localHosts.has(app.hostname) && ["http:", "https:"].includes(app.protocol));
  const db = new Pool({connectionString:process.env.DATABASE_URL});
  t.after(() => db.end());
  await requireTestDatabase(db);
  const browser = await chromium.launch({executablePath:process.env.SK_TEST_CHROMIUM});
  t.after(() => browser.close());
  const desktop = await browser.newContext({baseURL:app.origin});
  const mobile = await browser.newContext({baseURL:app.origin,viewport:{width:390,height:844}});
  const [admin,officer,child,first,second,relationA,relationB,otherClass,otherMeeting] = Array.from({length:9}, () => randomUUID());
  const tag = first.slice(0,8), participant = "Peserta "+tag, leader = "Petugas "+tag;
  const groupA = "Grup A "+tag, groupB = "Grup B "+tag, title = "Pertemuan "+tag, className = "Kelas BOR "+tag;
  const foreignTitle = "Pertemuan tertutup "+tag;
  async function login(ctx:BrowserContext, id:string, role:string) {
    const token = randomBytes(32).toString("hex");
    await db.query(`INSERT INTO auth_account(id,profile_id,email,name,password_hash,roles)
      VALUES($1,$1,$2,'Akun uji BOR',$3,$4)`, [id,id+"@example.invalid",randomBytes(32).toString("hex"),JSON.stringify([role])]);
    await db.query("INSERT INTO auth_session(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '15 minutes')",
      [createHash("sha256").update(token).digest("hex"),id]);
    await ctx.addCookies([{name:"eunike_session",value:token,httpOnly:true,url:app.origin},
      {name:"eunike_portal",value:role==="admin"?"admin":"member",httpOnly:true,url:app.origin}]);
  }
  try {
    await db.query("INSERT INTO profile(id,full_name) VALUES($1,'Admin BOR'),($2,$3),($4,$5)", [admin,officer,leader,child,participant]);
    await db.query('INSERT INTO "group"(id,group_name,is_active) VALUES($1,$2,true),($3,$4,true)', [first,groupA,second,groupB]);
    await db.query(`INSERT INTO profile_group(id,profile_id,group_id,is_anggota,is_pengurus,status) VALUES
      ($1,$2,$3,true,false,'Aktif'),($4,$2,$5,true,false,'Aktif'),(gen_random_uuid(),$6,$3,false,true,'Aktif')`,
      [relationA,child,first,relationB,second,officer]);
    await db.query("INSERT INTO bor_class(id,nama,created_by) VALUES($1,$2,$3)", [otherClass,"Kelas lain "+tag,admin]);
    await db.query("INSERT INTO bor_class_member(class_id,profile_group_id) VALUES($1,$2)", [otherClass,relationA]);
    await db.query(`INSERT INTO sk_meeting(id,kind,bor_class_id,title,meeting_date,counted,created_by)
      VALUES($1,'bor',$2,$3,current_date,true,$4)`, [otherMeeting,otherClass,foreignTitle,admin]);
    await login(desktop,admin,"admin"); await login(mobile,officer,"anggota");
    const manage = await desktop.newPage(), phone = await mobile.newPage();
    await manage.goto("/admin/bor");
    await manage.getByLabel("Nama kelas").fill(className);
    await manage.getByRole("button",{name:"Buat kelas"}).click();
    await manage.getByRole("heading",{name:className,exact:true}).waitFor();
    const classPath = new URL(manage.url()).pathname.replace("/admin/", "/portal/");
    await manage.getByLabel("Nama profil atau grup").fill(tag);
    await manage.getByRole("button",{name:"Cari",exact:true}).click();
    for (const group of [groupA,groupB]) {
      const choice = manage.getByRole("listitem").filter({hasText:participant+" · "+group+" · Anggota"});
      await choice.getByRole("button",{name:"Tambah peserta"}).click();
      await choice.getByText("Peserta kelas",{exact:true}).waitFor();
    }
    const candidate = manage.getByRole("listitem").filter({hasText:leader+" · "+groupA+" · Pengurus"});
    await candidate.getByRole("button",{name:"Tugaskan petugas"}).click();
    await manage.getByRole("button",{name:"Lepas penugasan"}).waitFor();

    await phone.goto("/portal");
    await phone.getByRole("link",{name:"BOR",exact:true}).click();
    const classLink = phone.locator(`a[href="${classPath}"]`);
    await classLink.waitFor();
    assert.equal(await phone.locator(`a[href="/portal/bor/${otherClass}"]`).count(), 0);
    await classLink.click();
    await phone.getByLabel("Nama pertemuan").fill(title);
    await phone.getByRole("button",{name:"Mulai pertemuan",exact:true}).click();
    await phone.getByRole("heading",{name:title,exact:true}).waitFor();
    const field = (group:string) => phone.getByRole("group",{name:participant+" · "+group,exact:true});
    await field(groupA).getByRole("button",{name:"Hadir",exact:true}).click();
    const meetingPath = new URL(phone.url()).pathname;
    await Promise.all([
      phone.waitForResponse(r => r.request().method()==="POST" && new URL(r.url()).pathname===meetingPath),
      phone.getByRole("button",{name:"Simpan absensi BOR"}).click(),
    ]);
    await phone.reload();
    assert.equal(await field(groupA).getByRole("button",{name:"Hadir",exact:true}).getAttribute("aria-pressed"), "true");
    assert.equal(await field(groupB).getByRole("button",{name:"Hadir",exact:true}).getAttribute("aria-pressed"), "false");
    const rows = (await db.query(`SELECT a.source_profile_group_id,a.is_masuk,a.version FROM absensi a
      JOIN absensi_sesi s ON s.id=a.sesi_id WHERE s.meeting_id=$1 AND a.profile_id=$2 ORDER BY s.group_id=$3 DESC`,
      [meetingPath.split("/").at(-1),child,first])).rows;
    assert.deepEqual(rows, [{source_profile_group_id:relationA,is_masuk:true,version:1},
      {source_profile_group_id:relationB,is_masuk:null,version:0}]);
    for (const path of ["/portal/bor/"+otherClass, "/portal/bor/sesi/"+otherMeeting]) {
      await phone.goto(path);
      assert.equal(await phone.getByRole("heading",{name:/404|tidak ditemukan/i}).count()>0 ||
        await phone.getByText("This page could not be found.",{exact:true}).count()>0, true);
      assert.equal(await phone.getByText(foreignTitle,{exact:true}).count(), 0);
      assert.equal(await phone.getByLabel("Nama pertemuan").count(), 0);
    }
  } finally {
    const actors = [admin,officer], groups = [first,second];
    await db.query("DELETE FROM audit_log WHERE actor_id=ANY($1::uuid[])", [actors]);
    await db.query("DELETE FROM absensi WHERE sesi_id IN (SELECT id FROM absensi_sesi WHERE group_id=ANY($1::uuid[]))", [groups]);
    await db.query("DELETE FROM absensi_sesi WHERE group_id=ANY($1::uuid[])", [groups]);
    await db.query("DELETE FROM sk_meeting WHERE created_by=ANY($1::uuid[])", [actors]);
    await db.query("DELETE FROM bor_class_member WHERE class_id IN (SELECT id FROM bor_class WHERE created_by=$1)", [admin]);
    await db.query("DELETE FROM bor_class_officer WHERE class_id IN (SELECT id FROM bor_class WHERE created_by=$1)", [admin]);
    await db.query("DELETE FROM bor_class WHERE created_by=$1", [admin]);
    await db.query("DELETE FROM profile_group WHERE group_id=ANY($1::uuid[])", [groups]);
    await db.query('DELETE FROM "group" WHERE id=ANY($1::uuid[])', [groups]);
    await db.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])", [actors]);
    await db.query("DELETE FROM profile WHERE id=ANY($1::uuid[])", [[...actors,child]]);
  }
});
