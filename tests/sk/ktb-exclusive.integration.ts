import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Pool } from "pg";
import { requireTestDatabase } from "../family/test-database";

const ktb = "1ddb619d-66dc-4cab-bd1a-5b785052af82";

test("Slot KTB tetap unik saat dua pengurus menulis, memindahkan, dan mengganti tipe grup", async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const profile = randomUUID(), groupA = randomUUID(), groupB = randomUUID(), local = randomUUID();
  try {
    await requireTestDatabase(pool);
    await pool.query("INSERT INTO group_type(id,group_type_name) VALUES($1,'KTB Kelompok') ON CONFLICT(id) DO NOTHING", [ktb]);
    await pool.query("INSERT INTO profile(id) VALUES($1)", [profile]);
    await pool.query('INSERT INTO "group"(id,group_type_id,is_active) VALUES($1,$4,true),($2,$4,true),($3,NULL,true)',[groupA,groupB,local,ktb]);
    const membership = `INSERT INTO profile_group(profile_id,group_id,is_anggota,is_pengurus,status) VALUES($1,$2,$3,$4,'Aktif')`;
    const left = await pool.connect(), right = await pool.connect();
    try {
      await Promise.all([left.query("BEGIN"),right.query("BEGIN")]);
      await Promise.all([left.query(membership,[profile,groupA,true,false]), right.query(membership,[profile,groupB,false,true])]);
      const commits = await Promise.allSettled([left.query("COMMIT"),right.query("COMMIT")]);
      assert.equal(commits.filter(item => item.status === "fulfilled").length,1);
      const failure = commits.find(item => item.status === "rejected");
      assert.ok(failure?.status === "rejected" && ["23505","40P01","40001"].includes(failure.reason.code));
      await Promise.all([left.query("ROLLBACK"),right.query("ROLLBACK")]);

      const active = async () => (await pool.query("SELECT group_id FROM profile_group WHERE active_ktb_profile_id=$1",[profile])).rows;
      const [row] = await active();
      const source = row.group_id as string, destination = source === groupA ? groupB : groupA;
      // Transfers may stage the destination first, matching group-management's write order.
      await left.query("BEGIN");
      await left.query(membership,[profile,destination,true,true]);
      await left.query("UPDATE profile_group SET status='Cuti' WHERE group_id=$1 AND profile_id=$2",[source,profile]);
      await left.query("COMMIT");
      assert.deepEqual(await active(),[{group_id:destination}]);

      // A REPEATABLE READ retag started before the following membership commit cannot
      // leave an unseen active KTB allocation behind. Either RI or uniqueness aborts it.
      await right.query("BEGIN ISOLATION LEVEL REPEATABLE READ");
      await right.query('SELECT id FROM "group" WHERE id=$1',[local]);
      await left.query(membership,[profile,local,false,true]);
      await assert.rejects(async () => {
        await right.query('UPDATE "group" SET group_type_id=$2 WHERE id=$1',[local,ktb]);
        await right.query("COMMIT");
      }, (error: {code?:string}) => ["23505","40001","23503"].includes(error.code ?? ""));
      await right.query("ROLLBACK");
      assert.deepEqual(await active(),[{group_id:destination}]);

      // Companion-only, Cuti, and archived groups do not consume a second slot.
      await pool.query("UPDATE profile_group SET is_pengurus=false,is_pendamping=true WHERE group_id=$1 AND profile_id=$2",[local,profile]);
      await pool.query('UPDATE "group" SET group_type_id=$2 WHERE id=$1',[local,ktb]);
      assert.deepEqual(await active(),[{group_id:destination}]);
      await pool.query('UPDATE "group" SET is_active=false WHERE id=$1',[destination]);
      assert.deepEqual(await active(),[]);
      await pool.query("UPDATE profile_group SET is_anggota=true WHERE group_id=$1 AND profile_id=$2",[local,profile]);
      assert.deepEqual(await active(),[{group_id:local}]);
      await assert.rejects(pool.query('UPDATE "group" SET is_active=true WHERE id=$1',[destination]),{constraint:"profile_group_active_ktb_uq"});
      assert.deepEqual(await active(),[{group_id:local}]);
    } finally {
      try { await Promise.all([left.query("ROLLBACK"),right.query("ROLLBACK")]); }
      finally { left.release(); right.release(); }
    }
  } finally {
    try {
      // Validate again before cleanup even when setup was refused.
      await requireTestDatabase(pool);
      await pool.query("DELETE FROM profile_group WHERE profile_id=$1",[profile]);
      await pool.query('DELETE FROM "group" WHERE id=ANY($1::uuid[])',[[groupA,groupB,local]]);
      await pool.query("DELETE FROM profile WHERE id=$1",[profile]);
    } finally { await pool.end(); }
  }
});
