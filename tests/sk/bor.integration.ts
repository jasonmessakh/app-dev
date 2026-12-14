import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { pool } from "../../src/hr/db";
import { borClassSessions,borClassSettings,changeBorClass,createBorClass,hasBorAssignment,listBorClasses,readBorMeeting,saveBorMarks,startBorMeeting } from "../../src/bor/service";
import { saveAttendance,wibDate } from "../../src/lib/member-attendance";
import { countedMeetings } from "../../src/member-attendance/report-data";
import { requireTestDatabase } from "../family/test-database";
import type { Role } from "../../src/db/schema-auth";

test("BOR mengkreditkan relasi persis, membatasi pengurus kelas dan menjaga snapshot", async () => {
  await requireTestDatabase(pool);
  const groupA=randomUUID(),groupB=randomUUID(),type=randomUUID();
  const labelA="Grup A "+groupA,labelB="Grup B "+groupB;
  const adminProfile=randomUUID(),officer=randomUUID(),person=randomUUID(),outsider=randomUUID(),companion=randomUUID();
  const profiles=[adminProfile,officer,person,outsider,companion], classId=randomUUID(), secondClass=randomUUID(), requestId=randomUUID();
  const relationA=randomUUID(),relationB=randomUUID(), officerA=randomUUID(),officerB=randomUUID(),otherB=randomUUID(),companionB=randomUUID();
  const actor=(profileId:string,role:Role="anggota")=>({id:randomUUID(),profileId,roles:[role],mustChangePassword:false});
  const admin=actor(adminProfile,"admin"), staff=actor(officer), otherOfficer=actor(outsider), bpe=actor(adminProfile,"karyawan");
  try {
    await pool.query("insert into profile(id,full_name) select x,'Profil uji' from unnest($1::uuid[]) x",[profiles]);
    await pool.query("insert into group_type(id) values($1)",[type]);
    await pool.query('insert into "group"(id,group_name,is_active,group_type_id) values($1,$4,true,$3),($2,$5,true,$3)',[groupA,groupB,type,labelA,labelB]);
    await pool.query(`insert into profile_group(id,group_id,profile_id,is_anggota,is_pengurus,is_pendamping,status) values
      ($1,$7,$9,true,true,false,'Aktif'),($2,$8,$9,true,false,false,'Aktif'),
      ($3,$7,$10,false,true,false,'Aktif'),($4,$8,$10,false,false,false,'Cuti'),
      ($5,$8,$11,false,true,false,'Aktif'),($6,$8,$12,false,false,true,'Aktif')`,
      [relationA,relationB,officerA,officerB,otherB,companionB,groupA,groupB,person,officer,outsider,companion]);
    await assert.rejects(createBorClass(bpe,classId,"Campuran"),/Super Admin/);
    await createBorClass(admin,classId,"Campuran");
    await createBorClass(admin,secondClass,"Kelas lain");
    await assert.rejects(changeBorClass(admin,classId,{action:"addOfficer",targetId:officer}),/pengurus aktif/);
    await assert.rejects(changeBorClass(admin,classId,{action:"addMember",targetId:companionB}),/Relasi peserta/);
    await assert.rejects(changeBorClass(admin,classId,{action:"addMember",targetId:officerB}),/Relasi peserta/);
    for (const targetId of [relationA,relationB,officerA]) await changeBorClass(admin,classId,{action:"addMember",targetId});
    await changeBorClass(admin,classId,{action:"addMember",targetId:relationA});
    await changeBorClass(admin,classId,{action:"addOfficer",targetId:officer});
    assert.ok(await hasBorAssignment(officer));
    assert.ok(!(await hasBorAssignment(outsider)));
    assert.equal((await listBorClasses(staff)).filter(c=>c.id===classId).length,1);
    await assert.rejects(borClassSessions(staff,secondClass),/tidak tersedia/);
    const date=wibDate(), input={requestId,date,title:"Pertemuan BOR",counted:true,expectedCount:0};
    await assert.rejects(startBorMeeting(otherOfficer,classId,input),/tidak tersedia/);
    await assert.rejects(startBorMeeting(admin,secondClass,input),/belum memiliki/);
    const requests=await Promise.all([startBorMeeting(staff,classId,input),startBorMeeting(staff,classId,input)]);
    assert.deepEqual(requests,[requestId,requestId]);
    await assert.rejects(startBorMeeting(staff,classId,{...input,requestId:randomUUID()}),/Daftar pertemuan berubah/);
    const session=await readBorMeeting(staff,requestId);
    assert.equal(session.entries.length,3);
    assert.deepEqual(new Set(session.entries.map(e=>e.relationId)),new Set([relationA,relationB,officerA]));
    const first=session.entries.find(e=>e.relationId===relationA)!;
    const second=session.entries.find(e=>e.relationId===relationB)!;
    assert.equal(first.profileId,second.profileId);
    assert.notEqual(first.sessionId,second.sessionId);
    const mark=(entryId:string,version=0)=>({entryId,version,present:true});
    await assert.rejects(saveBorMarks(otherOfficer,requestId,[mark(first.id)]),/tidak tersedia/);
    await assert.rejects(saveBorMarks(staff,requestId,[mark(first.id),mark(first.id)]),/ganda/);
    await assert.rejects(saveBorMarks(staff,requestId,[mark(first.id),mark(randomUUID())]),/di luar/);
    await assert.rejects(saveAttendance(officer,first.sessionId,[{profileId:person,version:0,present:true}]));
    const attempts=await Promise.allSettled([saveBorMarks(staff,requestId,[mark(first.id)]),saveBorMarks(staff,requestId,[mark(first.id)])]);
    assert.equal(attempts.filter(a=>a.status==="fulfilled").length,1);
    const recorded=await readBorMeeting(staff,requestId);
    assert.equal(recorded.entries.find(e=>e.id===first.id)?.present,true);
    assert.equal(recorded.entries.find(e=>e.id===second.id)?.present,null);
    const semester=date.slice(0,4)+(Number(date.slice(5,7))<=6?"-S1":"-S2");
    assert.equal((await countedMeetings(groupA,semester)).find(m=>m.id===first.sessionId)?.entries.find(e=>e.profileId===person)?.present,true);
    assert.equal((await countedMeetings(groupB,semester)).find(m=>m.id===second.sessionId)?.entries.find(e=>e.profileId===person)?.present,null);
    await changeBorClass(admin,classId,{action:"removeMember",targetId:relationB});
    assert.ok((await readBorMeeting(staff,requestId)).entries.some(e=>e.relationId===relationB));
    // Only verified children and officers can be picked after a source becomes a child class.
    await pool.query("insert into group_type_attendance_policy values($1,true,true,false,true,1)",[type]);
    const catalog = await borClassSettings(admin,classId,labelB,1);
    assert.ok(!catalog.candidates.some(c=>c.id===relationB));
    assert.ok(catalog.candidates.some(c=>c.id===otherB));
    await assert.rejects(changeBorClass(admin,classId,{action:"addMember",targetId:relationB}),/Relasi peserta/);
    await pool.query("update profile set is_role_child=true where id=$1",[person]);
    await changeBorClass(admin,classId,{action:"addMember",targetId:relationB});
    assert.ok((await borClassSettings(admin,classId,labelB,1)).candidates.some(c=>c.id===relationB));
    await pool.query("update profile_group set is_pengurus=false where id=$1",[officerA]);
    assert.ok(!(await hasBorAssignment(officer)));
    await assert.rejects(saveBorMarks(staff,requestId,[mark(second.id)]));
    assert.equal((await readBorMeeting(admin,requestId)).entries.length,3);
    await pool.query("update sk_meeting set cancelled_at=now(),cancelled_by=$1,cancel_reason='Uji' where id=$2",[adminProfile,requestId]);
    await assert.rejects(saveBorMarks(admin,requestId,[mark(second.id)]),/dibatalkan/);
  } finally {
    await pool.query("delete from audit_log where actor_id=any($1::uuid[])",[profiles]);
    await pool.query("delete from absensi where sesi_id in(select id from absensi_sesi where meeting_id=$1)",[requestId]);
    await pool.query("delete from absensi_sesi where meeting_id=$1",[requestId]);
    await pool.query("delete from sk_meeting where bor_class_id=any($1::uuid[])",[[classId,secondClass]]);
    for(const table of ["bor_class_officer","bor_class_member"]) await pool.query("delete from "+table+" where class_id=any($1::uuid[])",[[classId,secondClass]]);
    await pool.query("delete from bor_class where id=any($1::uuid[])",[[classId,secondClass]]);
    await pool.query("delete from profile_group where group_id=any($1::uuid[])",[[groupA,groupB]]);
    await pool.query('delete from "group" where id=any($1::uuid[])',[[groupA,groupB]]);
    await pool.query("delete from group_type_attendance_policy where type_id=$1",[type]);
    await pool.query("delete from group_type where id=$1",[type]);
    await pool.query("delete from profile where id=any($1::uuid[])",[profiles]);
  }
});
