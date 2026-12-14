import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Pool } from "pg";
import { requireTestDatabase } from "../family/test-database";

const ktbType = "1ddb619d-66dc-4cab-bd1a-5b785052af82";

test("0008 menghentikan konflik KTB, menjaga riwayat 0007 dan memvalidasi asal sesi", async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await requireTestDatabase(pool);
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      assert.equal((await db.query("SELECT relname FROM pg_class WHERE relnamespace='public'::regnamespace")).rowCount,
        0, "Gunakan database migrasi lokal _test yang kosong.");
      const journal = JSON.parse(await readFile("drizzle/meta/_journal.json", "utf8")) as { entries: { idx: number; tag: string }[] };
      for (const entry of journal.entries.filter(e => e.idx < 8)) {
        await db.query(await readFile(`drizzle/${entry.tag}.sql`, "utf8"));
      }
      const actor = randomUUID(), a = randomUUID(), b = randomUUID(), oldSession = randomUUID();
      await db.query("INSERT INTO group_type(id,group_type_name) VALUES ($1,'KTB nama lokal')", [ktbType]);
      await db.query('INSERT INTO "group"(id,group_type_id,is_active) VALUES ($1,$3,true),($2,$3,true)', [a,b,ktbType]);
      await db.query("INSERT INTO profile(id,full_name) VALUES ($1,'Sintetis')", [actor]);
      await db.query(`INSERT INTO profile_group(profile_id,group_id,status,is_anggota,is_pengurus)
        VALUES ($1,$2,'Aktif',true,false),($1,$3,'Aktif',false,true)`, [actor,a,b]);
      await db.query(`INSERT INTO absensi_sesi(id,group_id,tanggal_wib,sesi_ke_hari_ini,dihitung,dibuat_oleh_profile_id)
        VALUES($1,$2,'2026-10-12',1,true,$3)`, [oldSession,a,actor]);
      await db.query(`INSERT INTO absensi(sesi_id,profile_id,nama_peserta,is_masuk,catatan,version)
        VALUES ($1,$2,'Sebelum migrasi',true,'Tetap',3)`, [oldSession,actor]);
      const previous = async () => (await db.query(`SELECT
        (SELECT to_jsonb(s)-'meeting_id'-'cancelled_at'-'cancelled_by'-'cancel_reason' FROM absensi_sesi s WHERE id=$1) AS session,
        (SELECT to_jsonb(a)-'source_profile_group_id' FROM absensi a WHERE sesi_id=$1) AS mark`, [oldSession])).rows;
      const old = await previous();
      const upgrade = await readFile("drizzle/0008_bor_qr_meetings.sql", "utf8");
      await db.query("SAVEPOINT before_upgrade");
      await assert.rejects(db.query(upgrade), {code:"23505", constraint:"profile_group_active_ktb_uq"});
      await db.query("ROLLBACK TO SAVEPOINT before_upgrade");
      assert.equal((await db.query("SELECT to_regclass('public.bor_class') IS NULL AS clean")).rows[0].clean,true);
      assert.equal((await db.query("SELECT id FROM profile_group WHERE status='Aktif'")).rowCount,2);
      assert.deepEqual(await previous(),old);

      // A synthetic operator resolves only the conflicting source assignment before retrying.
      await db.query("UPDATE profile_group SET status='Cuti' WHERE profile_id=$1 AND group_id=$2",[actor,b]);
      await db.query(upgrade);
      assert.deepEqual(await previous(),old);
      assert.deepEqual((await db.query("SELECT meeting_id,cancelled_at,cancelled_by,cancel_reason FROM absensi_sesi")).rows[0],
        {meeting_id:null,cancelled_at:null,cancelled_by:null,cancel_reason:null});
      assert.equal((await db.query("SELECT source_profile_group_id FROM absensi")).rows[0].source_profile_group_id,null);
      assert.equal((await db.query("SELECT group_id FROM profile_group WHERE active_ktb_profile_id=$1",[actor])).rows[0].group_id,a);

      const bor = (await db.query("INSERT INTO bor_class(nama,created_by) VALUES('BOR sintetis',$1) RETURNING id",[actor])).rows[0].id;
      const meeting = (await db.query(`INSERT INTO sk_meeting(kind,bor_class_id,title,meeting_date,counted,created_by)
        VALUES('bor',$1,'Kelas','2026-12-01',true,$2) RETURNING id`,[bor,actor])).rows[0].id;
      await db.query(`INSERT INTO absensi_sesi(group_id,meeting_id,tanggal_wib,sesi_ke_hari_ini,dihitung,dibuat_oleh_profile_id)
        VALUES($1,$2,'2026-12-01',1,true,$3)`,[a,meeting,actor]);
      await db.query("SAVEPOINT duplicate_session");
      await assert.rejects(db.query(`INSERT INTO absensi_sesi(group_id,meeting_id,tanggal_wib,sesi_ke_hari_ini,dihitung,dibuat_oleh_profile_id)
        VALUES($1,$2,'2026-12-01',2,true,$3)`,[a,meeting,actor]),{constraint:"absensi_sesi_meeting_group_uq"});
      await db.query("ROLLBACK TO SAVEPOINT duplicate_session");
      await db.query("SAVEPOINT invalid_cancel");
      await assert.rejects(db.query("UPDATE sk_meeting SET cancelled_at=now() WHERE id=$1",[meeting]),{constraint:"sk_meeting_cancellation_ok"});
      await db.query("ROLLBACK TO SAVEPOINT invalid_cancel");
      const qr = `INSERT INTO sk_meeting(kind,title,meeting_date,counted,opens_at,closes_at,qr_token,created_by)
        VALUES ('qr','QR sintetis','2026-12-01',false,$1,$2,$3,$4)`;
      const token = randomUUID(), valid = ["2026-12-01T01:00:00Z","2026-12-01T02:00:00Z",token,actor];
      await db.query(qr,valid);
      await db.query("SAVEPOINT duplicate_qr");
      await assert.rejects(db.query(qr,valid),{constraint:"sk_meeting_qr_token_uq"});
      await db.query("ROLLBACK TO SAVEPOINT duplicate_qr");
      await assert.rejects(db.query(qr,[valid[1],valid[0],randomUUID(),actor]),{constraint:"sk_meeting_kind_ok"});
    } finally {
      try { await db.query("ROLLBACK"); } finally { db.release(); }
    }
  } finally { await pool.end(); }
});
