import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { pool } from "../../src/hr/db";
import { readSession, saveAttendance, startSession, wibDate } from "../../src/lib/member-attendance";

test("Sesi grup memakai daftar peserta tetap dan menolak perubahan yang kedaluwarsa", async () => {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(["localhost","127.0.0.1"].includes(url.hostname) && url.pathname.endsWith("_test"));
  const leader = randomUUID(), child = randomUUID(), group = randomUUID();
  await pool.query("insert into profile(id) values ($1),($2)", [leader,child]);
  await pool.query('insert into "group"(id,is_active) values ($1,true)', [group]);
  await pool.query("insert into profile_group(profile_id,group_id,is_pengurus,is_anggota,status) values ($1,$3,true,false,'Aktif'),($2,$3,false,true,'Aktif')",[leader,child,group]);
  const input = {counted:true, expectedCount:0,expectedDate:wibDate(),name:""};
  await assert.rejects(startSession(child,group,input));
  await assert.rejects(startSession(leader,group,{...input,counted:false}));
  const attempts = await Promise.allSettled([startSession(leader,group,input),startSession(leader,group,input)]);
  assert.equal(attempts.filter(x=>x.status==="fulfilled").length,1);
  const first = attempts.find(x=>x.status==="fulfilled")!.value;
  await startSession(leader,group,{...input,counted:false,name:"Latihan",expectedCount:1});
  await pool.query("update profile_group set status='Cuti' where profile_id=$1",[child]);
  assert.equal((await readSession(leader,first)).session.pending,1);
  const change = [{profileId:child,version:0,present:true,note:"Terlambat 10 menit"}];
  await saveAttendance(leader,first,change);
  await assert.rejects(saveAttendance(leader,first,change));
  assert.equal((await readSession(leader,first)).entries[0].note,change[0].note);
});
