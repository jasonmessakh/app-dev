import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { db } from "../../src/db";
import { family, profile, profileFamily, registrationSK, setting, visiMisi } from "../../src/db/schema";
import { daftarUlang } from "../../src/db/schema-admin";
import type { CurrentUser } from "../../src/lib/auth";
import { childErrors, sameChildren } from "../../src/lib/sk-children";
import { activePeriod, familyForm, individualRecipient, memberHousehold, ownsApplication, previousApplication } from "../../src/lib/sk-household";
import { pendaftaranForm } from "../../src/forms/pendaftaran";
import { visiMisiForm } from "../../src/forms/visi-misi";
import { loadForm, saveResponse } from "../../src/lib/forms-db";

const url = new URL(process.env.DATABASE_URL || "postgres://invalid/invalid");
assert.ok(["localhost","127.0.0.1","[::1]"].includes(url.hostname) && /^\/[\w-]+_test$/.test(url.pathname));

test("Pilih anak secara terpisah tanpa penghitungan umur atau duplikasi", () => {
  const one = {anak1Nama:"Nama Satu", anak1Lahir:"2012-07-05", anak1Gender:"Perempuan", anak1Daftar:"Tidak"};
  assert.ok(childErrors(one).anak1Daftar);
  const siblings = {...one, anak2Nama:"Dua", anak2Lahir:"2012-07-05", anak2Gender:"Laki-laki", anak2Daftar:"Ya"};
  assert.deepEqual(childErrors(siblings),{});
  assert.deepEqual(childErrors({...siblings,anak1Daftar:"Ya"}),{});
  assert.ok(childErrors({...siblings,anak2Nama:" nama   SATU "}).anak2Nama);
  assert.ok(childErrors({...siblings,anak2Lahir:""}).anak2Lahir);
  assert.ok(childErrors({...siblings,anak3Nama:"Tiga"}).anak3Daftar);
  assert.equal(sameChildren([{fullName:"Satu",birthDate:"2020-02-27"}], []),false);
});

test("Formulir cadangan dan versi terbit memakai pilihan satu orang tua yang sama", async () => {
  for (const def of [pendaftaranForm,visiMisiForm,(await loadForm("pendaftaran")).def,(await loadForm("visi-misi")).def]) {
    for (const mode of ["ayah","ibu"] as const) {
      const fields = familyForm(def,mode).sections.flatMap(s => s.fields.map(f => f.name));
      assert.ok(!fields.includes("marriageDate") && !fields.includes("tglAnniversary"));
      const present = mode === "ayah" ? ["namaAyah","fullNameHusband"] : ["namaIbu","fullNameWife"];
      const absent = mode === "ibu" ? ["namaAyah","fullNameHusband"] : ["namaIbu","fullNameWife"];
      assert.ok(present.some(key => fields.includes(key)) && !absent.some(key => fields.includes(key)));
    }
  }
});

test("Relasi keluarga, batas pengaju, periode lama yang berubah label dan akses anak", async () => {
  const rollback = new Error("rollback fixture");
  const form = await loadForm("pendaftaran");
  assert.ok(form.versionId, "Jalankan npm run db:deploy untuk menerbitkan formulir dasar.");
  await assert.rejects(db.transaction(async tx => {
    const [f] = await tx.insert(family).values({familyName:"Keluarga uji"}).returning();
    const people = await tx.insert(profile).values(["Ayah", "Ibu", "Anak"].map(role => ({fullName: role, isRoleChild:role==="Anak"}))).returning();
    const [dad,mom,child] = people.map(p => ({id: randomUUID(), profileId:p.id, name:"Uji", email:"", roles:["anggota"], roleCodes:[],
      mustChangePassword:false} as CurrentUser));
    await tx.insert(profileFamily).values(people.map(p => ({familyID:f.id, profileID:p.id, familyRoleName:p.fullName})));
    const [period] = await tx.insert(setting).values({category:"periode_sk",label:"Periode Uji"}).returning();
    const link = {familyId:f.id, owner:dad.profileId!};
    assert.equal(await ownsApplication(tx,dad,link),true);
    assert.equal(await ownsApplication(tx,mom,link),false);
    assert.equal(await ownsApplication(tx,null,link),false);
    assert.equal(await individualRecipient(tx,mom,f.id,"istri"),true);
    assert.equal(await individualRecipient(tx,mom,f.id,"suami"),false);
    assert.equal(await memberHousehold(tx,child),null);
    assert.equal(await memberHousehold(tx,{...dad,mustChangePassword:true}),null);
    assert.equal(await memberHousehold(tx,{...dad,roles:["admin"]}),null);
    assert.equal(await previousApplication(tx,f.id,period),false);
    const [reg] = await tx.insert(registrationSK).values({periode:"Label awal",status:"diterima"}).returning();
    await tx.insert(daftarUlang).values({registrationSKID:reg.id,familyID:f.id,status:"aktif"});
    assert.equal(await previousApplication(tx,f.id,{...period,label:"Label awal"}),true);
    await saveResponse(tx,{formCode:"pendaftaran",...form,subjectType:"registration_sk",subjectId:reg.id,values:{periode:period.id}});
    assert.equal(await previousApplication(tx,f.id,period),true);
    assert.equal(await previousApplication(tx,f.id,{id:randomUUID(),label:"Label awal"}),false);
    assert.equal(await previousApplication(tx,f.id,period,reg.id),false);
    await tx.update(setting).set({isActive:false}).where(eq(setting.id,period.id));
    assert.equal(await activePeriod(tx,period.id),null);
    const [other] = await tx.insert(family).values({familyName:"Lain"}).returning();
    await tx.insert(profileFamily).values({familyID:other.id,profileID:dad.profileId,familyRoleName:"Ayah"});
    assert.equal(await memberHousehold(tx,dad),null);
    assert.equal(await memberHousehold(tx,mom),null);
    throw rollback;
  }),e => e === rollback);
});

test("Database menolak ikatan keluarga setengah terisi dan periode ganda", async () => {
  const rollback = new Error("rollback fixture");
  await assert.rejects(db.transaction(async tx => {
    const [f] = await tx.insert(family).values({familyName:"Keluarga uji"}).returning();
    const [owner] = await tx.insert(profile).values({fullName:"Ibu"}).returning();
    const [period] = await tx.insert(setting).values({category:"periode_sk",label:"Periode Uji"}).returning();
    const base = { alamatLengkap:"Uji",namaAyah:"",waAyah:"",emailAyah:"",namaIbu:"Ibu",emailIbu:"uji@example.invalid",
      waIbu:"6281234567890",alasan:"Uji",namaAnak:"Anak",tglLahirAnak:"2016-02-12" };
    await tx.insert(visiMisi).values([base,base]);
    const linked = {...base,familyId:f.id,ownerProfileId:owner.id,periodId:period.id};
    await tx.insert(visiMisi).values(linked);
    for (const [row, code] of [[{...base,familyId:f.id},"23514"],[linked,"23505"]] as const) {
      await assert.rejects(tx.transaction(async inside => { await inside.insert(visiMisi).values(row); }),
        (e: unknown) => (e as {cause?:{code:string}}).cause?.code === code || (e as {code:string}).code === code);
    }
    assert.equal(await previousApplication(tx,f.id,period),true);
    const [n] = await tx.execute(sql`SELECT count(*)::int AS count FROM visi_misi WHERE family_id=${f.id}`);
    assert.equal(n.count,1);
    throw rollback;
  }),e => e === rollback);
});
