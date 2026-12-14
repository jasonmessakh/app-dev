import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { pool } from "../../src/hr/db";
import type { CurrentUser } from "../../src/lib/auth";
import { listSessions, readSession, saveAttendance } from "../../src/lib/member-attendance";
import { cancelMeeting, listAdminMeetings, MeetingAdminError, parseTarget, previewMeeting, type Target } from "../../src/member-attendance/meeting-admin";
import { countedMeetings, reportOptions } from "../../src/member-attendance/report-data";
import { semesterReport } from "../../src/member-attendance/report";

const actor = { id: randomUUID(), profileId: randomUUID(), roles: ["admin"] as CurrentUser["roles"], mustChangePassword: false };
const leader = randomUUID(), attendee = randomUUID(), classId = randomUUID();
const groups = [randomUUID(),randomUUID()];
const sessions: string[] = [], parents: string[] = [];
const date = "2096-07-13", semester = "2096-S2";
const reason = "Pembatalan pertemuan sintetis.";

before(async () => {
  const url = new URL(process.env.DATABASE_URL || "");
  assert.ok(["localhost","127.0.0.1","[::1]"].includes(url.hostname) && /^\/[\w-]+_test$/.test(url.pathname),
    "Gunakan PostgreSQL lokal berakhiran _test.");
  await pool.query("INSERT INTO profile(id,full_name) SELECT id,'Profil Pembatalan Uji' FROM unnest($1::uuid[]) id",
    [[actor.profileId,leader,attendee]]);
  await pool.query(`INSERT INTO auth_account(id,profile_id,email,name,password_hash,roles)
    VALUES($1,$2,$3,'Super Admin Uji','unused','["admin"]')`,[actor.id,actor.profileId,actor.id+"@example.test"]);
  await pool.query('INSERT INTO "group"(id,group_name,is_active) SELECT id,\'Grup Pembatalan Uji\',true FROM unnest($1::uuid[]) id',[groups]);
  await pool.query(`INSERT INTO profile_group(profile_id,group_id,is_pengurus,status)
    SELECT $1,id,TRUE,'Aktif' FROM unnest($2::uuid[]) id`,[leader,groups]);
  await pool.query("INSERT INTO bor_class(id,nama,created_by) VALUES($1,'Kelas Uji',$2)",[classId,actor.profileId]);
});
after(async () => {
  const url = new URL(process.env.DATABASE_URL || "");
  if (!["localhost","127.0.0.1","[::1]"].includes(url.hostname) || !/^\/[\w-]+_test$/.test(url.pathname)) return;
  await pool.query("DELETE FROM audit_log WHERE actor_id=ANY($1::uuid[])",[[actor.profileId,leader]]);
  await pool.query("DELETE FROM absensi WHERE sesi_id=ANY($1::uuid[])",[sessions]);
  await pool.query("DELETE FROM absensi_sesi WHERE id=ANY($1::uuid[])",[sessions]);
  await pool.query("DELETE FROM sk_meeting WHERE id=ANY($1::uuid[])",[parents]);
  await pool.query("DELETE FROM bor_class WHERE id=$1",[classId]);
  await pool.query("DELETE FROM profile_group WHERE group_id=ANY($1::uuid[])",[groups]);
  await pool.query('DELETE FROM "group" WHERE id=ANY($1::uuid[])',[groups]);
  await pool.query("DELETE FROM auth_account WHERE id=$1",[actor.id]);
  await pool.query("DELETE FROM profile WHERE id=ANY($1::uuid[])",[[actor.profileId,leader,attendee]]);
  await pool.end();
});

async function session(group: string, sequence: number, parentId: string | null = null) {
  const id = randomUUID();
  sessions.push(id);
  await pool.query(`INSERT INTO absensi_sesi(id,group_id,tanggal_wib,sesi_ke_hari_ini,dihitung,dibuat_oleh_profile_id,meeting_id)
    VALUES($1,$2,$3,$4,true,$5,$6)`,[id,group,date,sequence,leader,parentId]);
  await pool.query(`INSERT INTO absensi(sesi_id,profile_id,nama_peserta,is_masuk) VALUES($1,$2,'Nama saat sesi',true)`,[id,attendee]);
  return id;
}

test("Super Admin meninjau dampak dan hanya satu dari koreksi pengurus atau pembatalan sesi lama dapat menang", async () => {
  const id = await session(groups[0],1);
  const target: Target = { source:"session",id };
  const bpe = { ...actor,roles:["karyawan"] as CurrentUser["roles"] };
  await assert.rejects(listAdminMeetings(bpe),MeetingAdminError);
  await assert.rejects(previewMeeting(bpe,target),MeetingAdminError);
  await assert.rejects(cancelMeeting(bpe,target,reason,true,""),MeetingAdminError);
  assert.throws(() => parseTarget("session","invalid"),MeetingAdminError);
  const original = await previewMeeting(actor,target);
  assert.equal(original.counts.people,1);
  assert.equal(original.counts.present,1);
  await assert.rejects(cancelMeeting(actor,target,reason,false,original.stamp),/konfirmasi/i);
  await assert.rejects(cancelMeeting(actor,target," ",true,original.stamp),/alasan/i);
  await assert.rejects(cancelMeeting({ ...actor,id:randomUUID() },target,reason,true,original.stamp),/kewenangan/i);
  assert.ok((await countedMeetings(groups[0],semester)).some(row => row.id === id));
  const [cancel,save] = await Promise.allSettled([
    cancelMeeting(actor,target,reason,true,original.stamp),
    saveAttendance(leader,id,[{profileId:attendee,version:0,present:false}]),
  ]);
  assert.equal([cancel,save].filter(result => result.status === "fulfilled").length,1);
  if (cancel.status === "rejected") {
    assert.match(cancel.reason.message,/pratinjau/i);
    const fresh = await previewMeeting(actor,target);
    assert.equal(fresh.counts.present,0);
    await cancelMeeting(actor,target,reason,true,fresh.stamp);
  }
  await assert.rejects(saveAttendance(leader,id,[]),/dibatalkan/i);
  await assert.rejects(cancelMeeting(actor,target,reason,true,original.stamp),/sudah dibatalkan/i);
  assert.ok((await readSession(leader,id)).session.cancelledAt);
  assert.equal((await listSessions(leader,groups[0])).find(s => s.id === id)?.total,1);
  assert.equal((await reportOptions()).some(g => g.id === groups[0]),false);
  assert.deepEqual(semesterReport(await countedMeetings(groups[0],semester)).sections,[]);
  const audit = (await pool.query("SELECT detail FROM audit_log WHERE entity_id=$1 AND actor_id=$2 AND action='batalkan_pertemuan'",[id,actor.profileId])).rows;
  assert.equal(audit.length,1);
  assert.equal(audit[0].detail.reason,reason);
});

for (const [index,kind] of (["qr","bor"] as const).entries()) {
  test("pembatalan gabungan " + kind + " mencakup kedua grup dan menjaga satu identitas lintas grup", async () => {
    const id = randomUUID();
    parents.push(id);
    const isQr = kind === "qr";
    await pool.query(`INSERT INTO sk_meeting(id,kind,bor_class_id,title,meeting_date,counted,opens_at,closes_at,qr_token,created_by)
      VALUES($1,$2,$3,'Gabungan Uji',$4,true,$5,$6,$7,$8)`,
      [id,kind,isQr ? null : classId,date,isQr ? date+"T02:00:00Z" : null,isQr ? date+"T03:00:00Z" : null,isQr ? randomUUID() : null,actor.profileId]);
    const ids = await Promise.all(groups.map(group => session(group,index+2,id)));
    const target: Target = { source:"meeting",id };
    const preview = await previewMeeting(actor,target);
    assert.equal(preview.counts.groupCount,2);
    assert.equal(preview.counts.people,1);
    assert.equal(preview.counts.present,1);
    assert.equal(preview.counts.presentRecords,2);
    const list = await listAdminMeetings(actor,1,{q:"pEMBatalan uji",date});
    assert.ok((await listAdminMeetings(actor,1,{q:"GABUNGAN",date})).items.some(row => row.id === id));
    assert.ok(!(await listAdminMeetings(actor,1,{q:"GABUNGAN",date:"2096-07-14"})).items.some(row => row.id === id));
    assert.equal((await listAdminMeetings(actor,1,{q:"%",date})).items.length,0);
    await assert.rejects(listAdminMeetings(actor,1,{date:"2096-02-30"}),MeetingAdminError);
    assert.equal(list.items.filter(m => m.id === id).length,1);
    assert.ok(!list.items.some(m => ids.some(child => child === m.id)));
    await assert.rejects(previewMeeting(actor,{source:"session",id:ids[0]}),/tidak tersedia/i);
    if (kind === "bor") await assert.rejects(saveAttendance(leader,ids[0],[]),/layanan BOR/);
    else await saveAttendance(leader,ids[0],[]);
    await cancelMeeting(actor,target,reason,true,preview.stamp);
    const closed = await previewMeeting(actor,target);
    assert.ok(closed.meeting.cancelledAt);
    assert.equal(closed.meeting.reason,reason);
    assert.equal(closed.counts.presentRecords,2);
    for (const [i,child] of ids.entries()) {
      await assert.rejects(saveAttendance(leader,child,[]),/dibatalkan/i);
      assert.ok((await readSession(leader,child)).session.cancelledAt);
      assert.ok(!(await countedMeetings(groups[i],semester)).some(m => m.id === child));
    }
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM sk_meeting WHERE id=$1 AND cancelled_by=$2",[id,actor.profileId])).rows[0].n,1);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM absensi_sesi WHERE meeting_id=$1 AND cancelled_by=$2 AND cancel_reason=$3",[id,actor.profileId,reason])).rows[0].n,2);
  });
}
