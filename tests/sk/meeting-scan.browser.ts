import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import { chromium, type BrowserContext } from "playwright-core";
import { Pool } from "pg";
import { localHosts, requireTestDatabase } from "../family/test-database";
import { wibDate } from "../../src/lib/member-attendance";

test("Admin menerbitkan QR, anggota memindai, pengurus melihat sesi yang sama dan pembatalan menjaga riwayat", {timeout: 120_000}, async t => {
  const app = new URL(process.env.SK_TEST_APP_URL ?? "http://localhost:3000");
  assert.ok(localHosts.has(app.hostname) && ["http:","https:"].includes(app.protocol));
  const db = new Pool({connectionString:process.env.DATABASE_URL});
  t.after(() => db.end());
  await requireTestDatabase(db);
  const browser = await chromium.launch({executablePath:process.env.SK_TEST_CHROMIUM});
  t.after(() => browser.close());
  const desktop = await browser.newContext({baseURL:app.origin,viewport:{width:1280,height:850}});
  const mobile = await browser.newContext({baseURL:app.origin,viewport:{width:360,height:800}});
  const officer = await browser.newContext({baseURL:app.origin,viewport:{width:390,height:844}});
  const group = randomUUID(), name = "KTB Uji " + group.slice(0,8), title = "Kebaktian " + group.slice(0,8);
  const users = [randomUUID(),randomUUID(),randomUUID()];
  const [adminId,member,leader] = users;
  async function login(ctx:BrowserContext, id:string, role:string) {
    const key = randomBytes(32).toString("hex");
    await db.query(`INSERT INTO auth_account(id,profile_id,email,name,password_hash,roles) VALUES($1,$1,$2,'Uji',$3,$4)`,
      [id,id+"@example.invalid",randomBytes(32).toString("hex"),JSON.stringify([role])]);
    await db.query("INSERT INTO auth_session(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '15 minutes')",
      [createHash("sha256").update(key).digest("hex"),id]);
    await ctx.addCookies([{name:"eunike_session",value:key,url:app.origin,httpOnly:true},
      {name:"eunike_portal",value:role==="admin"?"admin":"member",url:app.origin,httpOnly:true}]);
  }
  try {
    await db.query("INSERT INTO profile(id,full_name) VALUES ($1,'Admin Uji'),($2,'Anggota Uji'),($3,'Pengurus Uji')",users);
    await db.query(`INSERT INTO "group"(id,group_name,group_type_id,is_active) VALUES($1,$2,'1ddb619d-66dc-4cab-bd1a-5b785052af82',true)`,[group,name]);
    await db.query(`INSERT INTO profile_group(group_id,profile_id,is_anggota,is_pengurus,status)
      VALUES ($1,$2,true,false,'Aktif'),($1,$3,true,true,'Aktif')`,[group,member,leader]);
    await login(desktop,adminId,"admin"); await login(mobile,member,"anggota"); await login(officer,leader,"anggota");
    const adminPage = await desktop.newPage(), phone = await mobile.newPage(), groupPage = await officer.newPage();
    await adminPage.goto("/admin/pertemuan/qr");
    await adminPage.getByLabel("Nama pertemuan").fill(title);
    await adminPage.getByLabel("Pilih grup tertentu").check();
    await adminPage.locator('input[name="groupId"][value="'+group+'"]').check();
    await adminPage.getByText("1 grup dipilih",{exact:true}).waitFor();
    await adminPage.getByLabel("Cari nama atau tipe grup").fill("grup-tidak-ada-"+randomUUID());
    await adminPage.getByText("Tidak ada grup yang cocok dengan pencarian.").waitFor();
    assert.equal(await adminPage.locator('input[type="hidden"][name="groupId"][value="'+group+'"]').count(),1);
    await adminPage.getByLabel("Tanggal WIB").fill(wibDate());
    await adminPage.getByLabel("Jam buka WIB").fill("00:00");
    await adminPage.getByLabel("Jam tutup WIB").fill("23:59");
    await adminPage.getByRole("button",{name:"Buat pertemuan dan kode QR"}).click();
    const qr = adminPage.getByRole("img",{name:/Kode QR kehadiran/});
    await qr.waitFor();
    const img = await qr.getAttribute("src");
    assert.ok(img && img.startsWith("data:image/png;base64,"));
    const download = adminPage.getByRole("link",{name:"Unduh QR (PNG)"});
    assert.equal(await download.getAttribute("href"),img);
    assert.match(await download.getAttribute("download") || "",/^qr-pertemuan-\d{4}-\d{2}-\d{2}-[a-f0-9-]+\.png$/);
    const file = {name:"pertemuan.png",mimeType:"image/png",buffer:Buffer.from(img.split(",")[1],"base64")};
    const upcoming = await db.query(`SELECT s.id FROM absensi_sesi s JOIN sk_meeting m ON m.id=s.meeting_id
      WHERE s.group_id=$1 AND m.title=$2`,[group,title]);
    assert.equal(upcoming.rowCount,1);
    const session = upcoming.rows[0].id;
    await phone.goto("/portal");
    await phone.getByRole("link",{name:"Scan QR",exact:true}).click();
    await phone.getByRole("heading",{name:"Scan QR"}).waitFor();
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth<=innerWidth));
    await phone.locator('input[type="file"]:enabled').waitFor();
    await phone.getByLabel("Pilih gambar QR").setInputFiles(file);
    async function scanFeedback(message: string) {
      try { await phone.getByText(message,{exact:true}).waitFor({timeout:12_000}); }
      catch { throw new Error("Pemindai menampilkan: " + (await phone.getByRole("status").allTextContents()).join(" | ")); }
    }
    await scanFeedback("Kehadiran Anda berhasil dicatat.");
    // Feed the QR rendered by the Admin page into a local virtual camera. No external camera service.
    await phone.evaluate(src => {document.body.dataset.virtualQr = src;}, img);
    await phone.evaluate(`(async () => {
      const canvas=document.createElement("canvas"); canvas.width=640; canvas.height=640;
      const ctx=canvas.getContext("2d");
      const img=new Image(); img.src=document.body.dataset.virtualQr; await img.decode();
      ctx.fillStyle="white";ctx.fillRect(0,0,640,640);ctx.drawImage(img,50,50,540,540);
      Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async () => {
        const media=canvas.captureStream(12);
        const timer=setInterval(() => {
          if (!media.active) clearInterval(timer); else ctx.drawImage(img,50,50,540,540);
        },90);
        return media;
      }});
    })()`);
    await phone.getByRole("button",{name:"Buka kamera"}).click();
    await scanFeedback("Kehadiran Anda sudah tercatat.");
    assert.equal((await db.query("SELECT version,is_masuk FROM absensi WHERE sesi_id=$1 AND profile_id=$2",[session,member])).rows[0].version,1);
    await groupPage.goto("/portal/absensi-anggota/"+session);
    await groupPage.getByText("Anggota Uji",{exact:true}).waitFor();
    await adminPage.getByRole("link",{name:"Tinjau pembatalan"}).click();
    await adminPage.getByText(/2 orang, 1 hadir/).waitFor();
    await adminPage.getByLabel("Alasan pembatalan").fill("Jadwal uji keliru");
    await adminPage.getByRole("checkbox",{name:/mengonfirmasi/}).check();
    await adminPage.getByRole("button",{name:"Batalkan pertemuan"}).click();
    await adminPage.getByText(/Dibatalkan · .*Jadwal uji keliru/).waitFor();
    await phone.locator('input[type="file"]:enabled').waitFor();
    await phone.getByLabel("Pilih gambar QR").setInputFiles(file);
    await phone.getByText(/Kode tidak berlaku/).waitFor();
    await groupPage.reload();
    await groupPage.getByText(/Dibatalkan/i).first().waitFor();
    assert.equal((await db.query("SELECT count(*)::int n FROM absensi WHERE sesi_id=$1 AND is_masuk",[session])).rows[0].n,1);
    await phone.goto("/admin/pertemuan");
    assert.equal(await phone.getByRole("heading",{name:"Daftar pertemuan"}).count(),0);
  } finally {
    const args = [group];
    await db.query("DELETE FROM audit_log WHERE actor_id=ANY($1::uuid[])",[users]);
    await db.query("DELETE FROM absensi WHERE sesi_id IN (SELECT id FROM absensi_sesi WHERE group_id=$1)",args);
    await db.query("DELETE FROM absensi_sesi WHERE group_id=$1",args);
    await db.query("DELETE FROM sk_meeting WHERE created_by=$1",[adminId]);
    await db.query("DELETE FROM profile_group WHERE group_id=$1",args);
    await db.query('DELETE FROM "group" WHERE id=$1',args);
    await db.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])",[users]);
    await db.query("DELETE FROM profile WHERE id=ANY($1::uuid[])",[users]);
  }
});
