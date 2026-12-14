import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import sharp from "sharp";
import { fields, ownProfile, profileRevision, updateOwnProfile } from "../../src/app/profil/profile-data";
import { profilePhotoSrc } from "../../src/app/profil/photo";
import { pool } from "../../src/hr/db";
import { requireTestDatabase } from "../family/test-database";

test("biodata mengikuti akun aktif, menjaga kolom administrasi dan mendeteksi penyuntingan bersamaan", async () => {
  await requireTestDatabase(pool);
  const account = randomUUID(), other = randomUUID(), profile = randomUUID(), otherProfile = randomUUID();
  const email = account + "@example.invalid";
  async function form(owner = account) {
    const record = await ownProfile(owner);
    assert.ok(record);
    const body = new FormData();
    body.set("revision", profileRevision(record));
    for (const field of fields) body.set(field.key, record[field.key] ?? "");
    return body;
  }
  try {
    await pool.query("INSERT INTO profile(id,full_name,profile_email,va_account,member_code) VALUES ($1,'A',$2,'VA123',9),($3,'B',NULL,NULL,NULL)",
      [profile, email, otherProfile]);
    await pool.query(`INSERT INTO auth_account(id,profile_id,email,name,password_hash)
      VALUES($1,$2,$3,'A','TEST'),($4,$5,$6,'B','TEST')`,
      [account, profile, email, other, otherProfile, other + "@example.invalid"]);
    const changes = await form();
    const stale = await form();
    changes.set("full_name", "Nama Baru"); changes.set("birthday", "1996-02-29");
    changes.set("alamat_rumah", "Alamat uji");
    const png = await sharp({ create: {width: 540, height: 540, channels: 3, background: "#612E8F"} }).png().toBuffer();
    changes.set("photo", new File([Uint8Array.from(png)], "sintetis.png", {type:"image/png"}));
    await updateOwnProfile(account, changes);
    const stored = await ownProfile(account);
    assert.equal(stored?.full_name, "Nama Baru");
    assert.equal(stored.alamat_rumah, "Alamat uji");
    assert.equal(stored.birthday, "1996-02-29");
    assert.equal(stored.profile_email, email);
    assert.equal(stored.va_account, "VA123");
    assert.equal(stored.member_code, 9);
    const src = profilePhotoSrc(stored.foto_profile);
    assert.ok(src?.startsWith("data:image/webp;base64,"));
    const image = await sharp(Buffer.from(src!.split(",")[1], "base64")).metadata();
    assert.equal(image.width, 512);
    assert.equal(image.format, "webp");
    assert.equal((await pool.query("SELECT name FROM auth_account WHERE id=$1",[account])).rows[0].name, "Nama Baru");
    for (const key of ["profile_id", "profile_email", "email", "va_account", "member_code", "is_role_super_admin"]) {
      const blocked = await form(); blocked.set(key, otherProfile);
      await assert.rejects(updateOwnProfile(account, blocked), /tidak dapat diubah/);
    }
    await assert.rejects(updateOwnProfile(account, stale), /sudah berubah/);
    await assert.rejects(updateOwnProfile(other, changes), /sudah berubah/);
    assert.equal((await ownProfile(other))?.full_name, "B");
    const invalid = await form();
    invalid.set("birthday", "2023-02-29");
    await assert.rejects(updateOwnProfile(account, invalid), /Tanggal lahir/);
    const badImage = await form();
    badImage.set("photo", new File(["sintetis"], "invalid.png", {type:"image/png"}));
    await assert.rejects(updateOwnProfile(account, badImage), /foto/i);
    const removed = await form(); removed.set("remove_photo", "on");
    await updateOwnProfile(account, removed);
    assert.equal((await ownProfile(account))?.foto_profile, null);
    const blocked = await form();
    await pool.query("UPDATE auth_account SET must_change_password=true WHERE id=$1", [account]);
    await assert.rejects(updateOwnProfile(account, blocked), /sesi/);
    await pool.query("UPDATE auth_account SET must_change_password=false,active=false WHERE id=$1", [account]);
    await assert.rejects(updateOwnProfile(account, blocked), /sesi/);
    await pool.query("UPDATE auth_account SET active=true,profile_id=NULL WHERE id=$1", [account]);
    await assert.rejects(updateOwnProfile(account, blocked), /belum tertaut/);
  } finally {
    await pool.query("DELETE FROM auth_account WHERE id=ANY($1::uuid[])", [[account,other]]);
    await pool.query("DELETE FROM profile WHERE id=ANY($1::uuid[])", [[profile,otherProfile]]);
    await pool.end();
  }
});
