import assert from "node:assert/strict";
import test from "node:test";
import {randomUUID, randomBytes} from "node:crypto";
import {pool, transaction} from "../../src/hr/db";
import {calendarEvents} from "../../src/calendar/events";
import {createMeetingGroupSession} from "../../src/lib/member-attendance";
import type {CurrentUser} from "../../src/lib/auth";
import {requireTestDatabase} from "../family/test-database";

test("Agenda QR/BOR menampilkan satu pertemuan, mengikuti grup, penugasan, dan pembatalan", async t => {
  t.after(() => pool.end());
  await requireTestDatabase(pool);
  const group=randomUUID(), cls=randomUUID(), qr=randomUUID(), bor=randomUUID();
  const admin=randomUUID(), teacher=randomUUID(), participant=randomUUID(), outsider=randomUUID();
  const profiles=[admin,teacher,participant,outsider], date="2046-04-10";
  const user=(profileId:string,roles:CurrentUser["roles"]):CurrentUser=>({
    id:profileId,email:"",name:"",profileId,roles,roleCodes:[],mustChangePassword:false,
  });
  const read=async (id:string,mode:"personal"|"admin",roles:CurrentUser["roles"]=["anggota"]) =>
    (await calendarEvents(user(id,roles),mode,date,"2046-04-11","sk"))
      .filter(row=>row.id === "pertemuan:"+qr || row.id === "pertemuan:"+bor);
  try {
    await transaction(async c=>{
      await c.query("INSERT INTO profile(id,full_name) SELECT p,'Uji agenda' FROM unnest($1::uuid[]) p",[profiles]);
      await c.query('INSERT INTO "group"(id,is_active) VALUES($1,true)',[group]);
      const pg=await c.query(`INSERT INTO profile_group(profile_id,group_id,is_anggota,is_pengurus,status)
        VALUES($1,$3,true,false,'Aktif'),($2,$3,false,true,'Aktif') RETURNING id,profile_id`,[participant,teacher,group]);
      const member=pg.rows.find(r=>r.profile_id===participant).id;
      await c.query("INSERT INTO bor_class(id,nama,created_by) VALUES($1,'Kelas kalender',$2)",[cls,admin]);
      await c.query("INSERT INTO bor_class_member(class_id,profile_group_id) VALUES($1,$2)",[cls,member]);
      await c.query("INSERT INTO bor_class_officer(class_id,profile_id) VALUES($1,$2)",[cls,teacher]);
      await c.query(`INSERT INTO sk_meeting(id,kind,bor_class_id,title,meeting_date,counted,opens_at,closes_at,qr_token,created_by)
        VALUES($1,'bor',$3,'Pertemuan BOR',$4,true,NULL,NULL,NULL,$5),
          ($2,'qr',NULL,'Pertemuan QR',$4,true,'2046-04-10T01:00Z','2046-04-10T03:00Z',$6,$5)`,
        [bor,qr,cls,date,admin,randomBytes(32).toString("base64url")]);
      const input={groupId:group,date,title:"Dalam kelas",counted:true,profileId:admin};
      await createMeetingGroupSession(c,{...input,meetingId:bor,profileGroupIds:[member]});
      await createMeetingGroupSession(c,{...input,meetingId:qr});
    });
    const each=await read(participant,"personal");
    assert.equal(each.length,2);
    assert.equal(each.find(e=>e.id.endsWith(qr))?.href,"/portal/scan-qr");
    assert.equal(each.find(e=>e.id.endsWith(qr))?.time,"08:00");
    assert.equal(each.find(e=>e.id.endsWith(bor))?.href,null);
    assert.equal((await read(teacher,"personal")).find(e=>e.id.endsWith(bor))?.href,"/portal/bor/sesi/"+bor);
    assert.equal((await read(teacher,"personal")).find(e=>e.id.endsWith(qr))?.href,"/portal/absensi-anggota");
    assert.equal((await read(outsider,"personal")).length,0);
    assert.equal((await read(outsider,"admin",["karyawan"])).length,0);
    assert.equal((await read(admin,"admin",["admin"])).length,2);
    await pool.query("UPDATE sk_meeting SET cancelled_at=now(),cancelled_by=$2,cancel_reason='Uji' WHERE id=$1",[qr,admin]);
    assert.equal((await read(admin,"admin",["admin"])).length,1);
    await pool.query("UPDATE profile_group SET status='Cuti' WHERE group_id=$1 AND profile_id=$2",[group,teacher]);
    assert.equal((await read(teacher,"personal")).length,0);
    await pool.query("UPDATE profile_group SET status='Cuti' WHERE group_id=$1 AND profile_id=$2",[group,participant]);
    assert.equal((await read(participant,"personal")).length,0);
  } finally {
    await transaction(async c=>{
      await c.query("DELETE FROM absensi WHERE sesi_id IN (SELECT id FROM absensi_sesi WHERE group_id=$1)",[group]);
      await c.query("DELETE FROM absensi_sesi WHERE group_id=$1",[group]);
      await c.query("DELETE FROM sk_meeting WHERE id=ANY($1::uuid[])",[[bor,qr]]);
      await c.query("DELETE FROM bor_class_officer WHERE class_id=$1",[cls]);
      await c.query("DELETE FROM bor_class_member WHERE class_id=$1",[cls]);
      await c.query("DELETE FROM bor_class WHERE id=$1",[cls]);
      await c.query("DELETE FROM profile_group WHERE group_id=$1",[group]);
      await c.query('DELETE FROM "group" WHERE id=$1',[group]);
      await c.query("DELETE FROM profile WHERE id=ANY($1::uuid[])",[profiles]);
    });
  }
});
