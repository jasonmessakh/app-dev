import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, test } from "node:test";
import QRCode from "qrcode";
import { pool } from "../../src/hr/db";
import { saveAttendance, wibDate } from "../../src/lib/member-attendance";
import { checkInQr, createQrMeeting, qrMeetingCatalog, readQrMeeting, type MeetingTarget } from "../../src/member-attendance/qr-meetings";

before(async () => {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(["localhost","127.0.0.1","[::1]"].includes(url.hostname) && url.pathname.endsWith("_test"));
  assert.equal((await pool.query("SELECT current_database() AS name")).rows[0].name,url.pathname.slice(1));
});
async function user(role="anggota") {
  const accountId = randomUUID(), profileId = randomUUID();
  await pool.query("INSERT INTO profile(id,full_name) VALUES($1,$2)",[profileId,"Profil QR "+profileId.slice(0,8)]);
  await pool.query(`INSERT INTO auth_account(id,profile_id,name,email,password_hash,roles)
    VALUES($1,$2,'Penguji QR',$3,'unused',$4::jsonb)`,[accountId,profileId,accountId+"@example.test",JSON.stringify([role])]);
  return {accountId,profileId};
}
async function type() {
  return (await pool.query("INSERT INTO group_type(group_type_name) VALUES($1) RETURNING id",["Tipe QR "+randomUUID()])).rows[0].id as string;
}
async function group(typeId:string) {
  return (await pool.query('INSERT INTO "group"(group_name,group_type_id,is_active) VALUES($1,$2,true) RETURNING id',["Grup QR "+randomUUID(),typeId])).rows[0].id as string;
}
async function assign(profile:string,groupId:string,officer=false) {
  return (await pool.query(`INSERT INTO profile_group(profile_id,group_id,is_anggota,is_pengurus,status)
    VALUES($1,$2,true,$3,'Aktif') RETURNING id`,[profile,groupId,officer])).rows[0].id;
}
function input(target:MeetingTarget) {
  return {requestId:randomUUID(),title:"Pertemuan QA",date:wibDate(),opens:"08:00",closes:"10:30",counted:true,target};
}
async function open(meeting:string) {
  await pool.query(`UPDATE sk_meeting SET opens_at=clock_timestamp()-interval '2 minutes',
    closes_at=clock_timestamp()+interval '2 minutes' WHERE id=$1`,[meeting]);
}
const targetGroup = (id:string) => ({mode:"groups" as const,groupIds:[id]});

test("QR disiapkan sekali oleh Super Admin, grup kosong dilaporkan, dan dua pemindaian mencatat satu profil satu kali",async () => {
  const admin=await user("admin"), a=await user(), b=await user(), officer=await user(), bpe=await user("karyawan");
  const typeId=await type(), one=await group(typeId), two=await group(typeId), empty=await group(typeId);
  const aLink=await assign(a.profileId,one);
  await assign(officer.profileId,one,true); await assign(b.profileId,two);
  const request=input({mode:"type",typeId});
  await assert.rejects(() => createQrMeeting(bpe.accountId,request),/Super Admin/);
  await assert.rejects(() => qrMeetingCatalog(a.accountId),/Super Admin/);
  const ids=await Promise.all([createQrMeeting(admin.accountId,request),createQrMeeting(admin.accountId,request)]);
  assert.deepEqual(ids,[request.requestId,request.requestId]);
  await assert.rejects(() => createQrMeeting(admin.accountId,{...request,title:"Berbeda"}),/Formulir sudah digunakan/);
  const detail=await readQrMeeting(admin.accountId,ids[0]);
  assert.ok(detail?.payload);
  assert.deepEqual(detail.groups.map(g=>g.id).sort(),[one,two].sort());
  assert.deepEqual(detail.skipped.map(g=>g.id),[empty]);
  assert.match(await QRCode.toDataURL(detail.payload),/^data:image\/png;base64,/);
  const catalog=await qrMeetingCatalog(admin.accountId);
  assert.ok(catalog.meetings.some(m=>m.id===ids[0]));
  assert.ok(!JSON.stringify(catalog).includes(detail.payload.slice("eunike:qr:".length)));
  await assert.rejects(() => readQrMeeting(bpe.accountId,ids[0]),/Super Admin/);
  await open(ids[0]);
  const results=await Promise.all([checkInQr(a.accountId,detail.payload),checkInQr(a.accountId,detail.payload)]);
  assert.equal(results.filter(r=>r.already).length,1);
  const session=results[0].sessionId;
  const saved=(await pool.query(`SELECT is_masuk,version,source_profile_group_id,dicatat_oleh_profile_id FROM absensi
    WHERE sesi_id=$1 AND profile_id=$2`,[session,a.profileId])).rows[0];
  assert.deepEqual(saved,{is_masuk:true,version:1,source_profile_group_id:aLink,dicatat_oleh_profile_id:a.profileId});
  assert.equal((await pool.query("SELECT is_masuk FROM absensi WHERE sesi_id=$1 AND profile_id=$2",[session,officer.profileId])).rows[0].is_masuk,null);
  await assert.rejects(() => saveAttendance(officer.profileId,session,[{profileId:a.profileId,version:0,present:false}]),/berubah/);
  await saveAttendance(officer.profileId,session,[{profileId:a.profileId,version:1,present:false}]);
  await assert.rejects(() => checkInQr(a.accountId,detail.payload!),/tidak hadir/);
  await assert.rejects(() => checkInQr(bpe.accountId,detail.payload!),/peserta aktif/);
  assert.throws(() => checkInQr(a.accountId,detail.payload+"?profile="+b.profileId),/tidak valid/);
  assert.equal((await pool.query(`SELECT count(*)::int AS n FROM audit_log
    WHERE action='scan_qr' AND actor_id=$1 AND detail->>'meetingId'=$2`,[a.profileId,ids[0]])).rows[0].n,1);
});

test("QR menolak grup kosong eksplisit dan profil ganda lintas grup tanpa menyisakan sesi",async () => {
  const admin=await user("admin"), a=await user();
  const typeId=await type(), one=await group(typeId), two=await group(typeId);
  await assign(a.profileId,one);
  const empty=input({mode:"groups",groupIds:[one,two]});
  await assert.rejects(() => createQrMeeting(admin.accountId,empty),/belum memiliki peserta/);
  await assign(a.profileId,two);
  const multi=input({mode:"type",typeId});
  await assert.rejects(() => createQrMeeting(admin.accountId,multi),/1 peserta terdaftar di beberapa grup/);
  const badTime={...input(targetGroup(one)),opens:"12:00",closes:"11:00"};
  assert.throws(() => createQrMeeting(admin.accountId,badTime),/rentang waktu WIB/);
  assert.equal((await pool.query("SELECT count(*)::int AS n FROM sk_meeting WHERE id=ANY($1::uuid[])",[[empty.requestId,multi.requestId]])).rows[0].n,0);
  assert.equal((await pool.query("SELECT count(*)::int AS n FROM absensi_sesi WHERE group_id=ANY($1::uuid[])",[[one,two]])).rows[0].n,0);
  const addon={...input(targetGroup(one)),counted:false};
  await createQrMeeting(admin.accountId,addon);
  assert.equal((await pool.query("SELECT dihitung FROM absensi_sesi WHERE meeting_id=$1",[addon.requestId])).rows[0].dihitung,false);
  const emptyType=await type(); await group(emptyType);
  await assert.rejects(() => createQrMeeting(admin.accountId,input({mode:"type",typeId:emptyType})),/Seluruh grup/);
});

test("QR memeriksa jam layanan, status akun, relasi sumber yang sama, dan pembatalan meskipun token sudah dimiliki",async () => {
  const admin=await user("admin"), member=await user();
  const id=await group(await type()), source=await assign(member.profileId,id);
  const meeting=await createQrMeeting(admin.accountId,input(targetGroup(id)));
  const detail=await readQrMeeting(admin.accountId,meeting); assert.ok(detail?.payload);
  const qr=detail.payload;
  for (const periods of [["-2 hours","-1 hour"],["1 hour","2 hours"]]) {
    await pool.query("UPDATE sk_meeting SET opens_at=clock_timestamp()+$2::interval,closes_at=clock_timestamp()+$3::interval WHERE id=$1",[meeting,...periods]);
    await assert.rejects(() => checkInQr(member.accountId,qr),/tidak berlaku/);
  }
  await open(meeting);
  await pool.query("UPDATE auth_account SET active=false WHERE id=$1",[member.accountId]);
  await assert.rejects(() => checkInQr(member.accountId,qr),/Akun aktif/);
  await pool.query("UPDATE auth_account SET active=true WHERE id=$1",[member.accountId]);
  await pool.query("UPDATE profile_group SET status='Cuti' WHERE id=$1",[source]);
  await assert.rejects(() => checkInQr(member.accountId,qr),/peserta aktif/);
  await pool.query("UPDATE profile_group SET status='Aktif' WHERE id=$1",[source]);
  await pool.query("UPDATE sk_meeting SET cancelled_at=clock_timestamp(),cancelled_by=$2,cancel_reason='QA' WHERE id=$1",[meeting,admin.profileId]);
  await assert.rejects(() => checkInQr(member.accountId,qr),/tidak berlaku/);
  assert.equal((await readQrMeeting(admin.accountId,meeting))?.payload,null);
  assert.equal((await pool.query(`SELECT a.version FROM absensi a JOIN absensi_sesi s ON a.sesi_id=s.id
    WHERE s.meeting_id=$1 AND a.profile_id=$2`,[meeting,member.profileId])).rows[0].version,0);
});

test("scan KTB dan edit petugas serentak hanya memenangkan satu penulisan di grup sumber",async () => {
  const ktb="1ddb619d-66dc-4cab-bd1a-5b785052af82";
  await pool.query("INSERT INTO group_type(id,group_type_name) VALUES($1,'KTB Kelompok') ON CONFLICT(id) DO NOTHING",[ktb]);
  const admin=await user("admin"), participant=await user(), officer=await user();
  const classId=await group(ktb), otherGroup=await group(await type());
  await assign(officer.profileId,classId,true);
  const source=await assign(participant.profileId,classId);
  await assign(participant.profileId,otherGroup);
  const meeting=await createQrMeeting(admin.accountId,input(targetGroup(classId)));
  const detail=await readQrMeeting(admin.accountId,meeting); assert.ok(detail?.payload);
  await open(meeting);
  const session=(await pool.query("SELECT id FROM absensi_sesi WHERE meeting_id=$1 AND group_id=$2",[meeting,classId])).rows[0].id;
  const results=await Promise.allSettled([
    checkInQr(participant.accountId,detail.payload),
    saveAttendance(officer.profileId,session,[{profileId:participant.profileId,version:0,present:false}]),
  ]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.equal(results.filter(r=>r.status==="rejected").length,1);
  const rows=(await pool.query(`SELECT a.version,a.is_masuk,a.source_profile_group_id,s.group_id FROM absensi a
    JOIN absensi_sesi s ON s.id=a.sesi_id WHERE s.meeting_id=$1 AND a.profile_id=$2`,[meeting,participant.profileId])).rows;
  assert.deepEqual(rows,[{version:1,is_masuk:results[0].status==="fulfilled",source_profile_group_id:source,group_id:classId}]);
});
