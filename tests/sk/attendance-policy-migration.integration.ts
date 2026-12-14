import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Pool, type PoolClient } from "pg";
import { importGroupMaster } from "../../src/db/import-group-master";
import { requireTestDatabase } from "../family/test-database";

const balita = "9d34d017-c04f-4d81-b670-d7ab6d2068cd";
const kecil = "bd5ba3eb-9315-4d77-9e55-f34e6cf6602c";

async function expectConstraint(db: PoolClient, sql: string, params: string[], constraint: string) {
  await db.query("SAVEPOINT constraint_case");
  try {
    await assert.rejects(db.query(sql, params), { constraint });
  } finally {
    await db.query("ROLLBACK TO SAVEPOINT constraint_case");
    await db.query("RELEASE SAVEPOINT constraint_case");
  }
}

// This test owns its transaction on an empty, dedicated local _test database.
// It exercises the actual published SQL and always rolls back, including DDL.
test("Migrasi 0007 mempertahankan data 0006 dan mengikat kebijakan serta keluarga ke sesi yang benar", async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await requireTestDatabase(pool);
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      const relations = await db.query("SELECT relname FROM pg_class WHERE relnamespace='public'::regnamespace");
      assert.equal(relations.rowCount, 0, "Pakai database migrasi lokal _test yang kosong.");
      const journal = JSON.parse(await readFile("drizzle/meta/_journal.json", "utf8")) as { entries: {idx: number; tag: string}[] };
      for (const entry of journal.entries.filter(e => e.idx < 7)) {
        await db.query(await readFile(`drizzle/${entry.tag}.sql`, "utf8"));
      }
      const groupId = randomUUID(), untyped = randomUUID(), legacySession = randomUUID();
      const child = randomUUID(), parent = randomUUID(), familyId = randomUUID();
      await db.query("INSERT INTO group_type(id,group_type_name) VALUES ($1,'Tipe berganti nama')", [balita]);
      await db.query('INSERT INTO "group"(id,group_type_id,is_active) VALUES ($1,$2,true),($3,NULL,true)', [groupId, balita, untyped]);
      await db.query("INSERT INTO profile(id) VALUES ($1),($2)", [child, parent]);
      await db.query("INSERT INTO family(id) VALUES ($1)", [familyId]);
      await db.query(`INSERT INTO profile_group(profile_id,group_id,is_anggota,is_pendamping,is_pengurus,status)
        VALUES ($1,$3,true,NULL,false,'Aktif'),($2,$3,false,true,true,'Cuti')`, [child, parent, groupId]);
      await db.query(`INSERT INTO absensi_sesi(id,group_id,tanggal_wib,sesi_ke_hari_ini,dihitung,dibuat_oleh_profile_id)
        VALUES ($1,$2,'2026-12-01',1,true,$3)`, [legacySession, groupId, parent]);
      await db.query(`INSERT INTO absensi(sesi_id,profile_id,nama_peserta,is_masuk,catatan,version)
        VALUES ($1,$2,'Nama pada sesi lama',true,'Catatan lama',4)`, [legacySession, child]);
      const oldRows = async () => (await db.query(`SELECT
        (SELECT to_jsonb(s)-'policy_snapshot' FROM absensi_sesi s WHERE s.id=$1) AS session,
        (SELECT to_jsonb(a)-'participant_kind'-'family_id' FROM absensi a WHERE a.sesi_id=$1) AS attendance,
        (SELECT jsonb_agg(to_jsonb(pg)-'auto_companion' ORDER BY pg.id) FROM profile_group pg) AS memberships`,
      [legacySession])).rows[0];
      const before = await oldRows();
      await db.query(await readFile("drizzle/0007_sk_attendance_policy.sql", "utf8"));
      assert.deepEqual(await oldRows(), before);
      assert.deepEqual((await db.query(`SELECT s.policy_snapshot, a.family_id, a.participant_kind FROM absensi_sesi s
        JOIN absensi a ON a.sesi_id=s.id WHERE s.id=$1`, [legacySession])).rows, [
        { policy_snapshot: null, family_id: null, participant_kind: null },
      ]);
      assert.equal((await db.query("SELECT 1 FROM profile_group WHERE auto_companion")).rowCount, 0);
      assert.equal((await db.query("SELECT 1 FROM absensi_family_link UNION ALL SELECT 1 FROM absensi_guest")).rowCount, 0);

      const effective = (group: string) => db.query(`SELECT include_officers,split_officers,track_companions,child_class,version
        FROM group_attendance_policy WHERE group_id=$1`, [group]).then(result => result.rows[0]);
      assert.deepEqual(await effective(groupId), {include_officers: true, split_officers: true, track_companions: true, child_class: true, version: 0});
      assert.deepEqual(await effective(untyped), {include_officers: false, split_officers: false, track_companions: false, child_class: false, version: 0});
      const adult = randomUUID();
      await db.query("INSERT INTO group_type(id,group_type_name) VALUES ($1,'Lokal'),($2,'Nama sebarang')", [adult, kecil]);
      assert.deepEqual((await db.query(`SELECT child_class,track_companions,split_officers FROM group_type_attendance_settings
        WHERE type_id=$1`, [kecil])).rows[0], {child_class: true, track_companions: false, split_officers: true});
      await db.query('UPDATE "group" SET group_type_id=$2 WHERE id=$1', [untyped, adult]);
      assert.deepEqual(await effective(untyped), {include_officers: true, split_officers: false, track_companions: false, child_class: false, version: 0});
      await db.query("INSERT INTO group_type_attendance_policy VALUES ($1,true,true,false,false,1)", [adult]);
      assert.deepEqual(await effective(untyped), {include_officers: true, split_officers: true, track_companions: false, child_class: false, version: 1});
      await expectConstraint(db, "INSERT INTO group_type_attendance_policy VALUES ($1,true,true,true,false,1)", [kecil], "group_policy_companions_ok");

      const current = randomUUID(), sibling = randomUUID(), outsider = randomUUID();
      await db.query("INSERT INTO profile(id) VALUES ($1),($2)", [sibling, outsider]);
      await db.query(`INSERT INTO absensi_sesi(id,group_id,tanggal_wib,sesi_ke_hari_ini,dihitung,dibuat_oleh_profile_id,policy_snapshot)
        VALUES ($1,$2,'2026-12-02',1,true,$3,'{"version":0}')`, [current, groupId, parent]);
      await db.query(`INSERT INTO absensi(sesi_id,profile_id,nama_peserta,participant_kind,family_id)
        VALUES ($1,$2,'Anak A','child',$5),($1,$3,'Anak B','child',$5),($1,$4,'Orang tua','companion',$5)`, [current, child, sibling, parent, familyId]);
      const link = "INSERT INTO absensi_family_link(sesi_id,child_profile_id,companion_profile_id,family_id,family_role) VALUES ($1,$2,$3,$4,'Ayah')";
      await db.query(link, [current, child, parent, familyId]);
      await db.query(link, [current, sibling, parent, familyId]);
      assert.equal((await db.query("SELECT profile_id FROM absensi WHERE sesi_id=$1 AND profile_id=$2", [current, parent])).rowCount, 1);
      await expectConstraint(db, link, [current, child, parent, familyId], "absensi_family_link_pk");
      await expectConstraint(db, link, [legacySession, child, parent, familyId], "absensi_family_companion_fk");
      const guest = "INSERT INTO absensi_guest(sesi_id,child_profile_id,nama) VALUES ($1,$2,$3)";
      await db.query(guest, [current, child, "Nenek"]);
      await expectConstraint(db, guest, [current, child, "Paman"], "absensi_guest_pk");
      await expectConstraint(db, guest, [current, outsider, "Nenek"], "absensi_guest_child_fk");
      await expectConstraint(db, guest, [current, sibling, "   "], "absensi_guest_name_ok");
      assert.deepEqual(await oldRows(), before);

      // Imported UUIDs set the initial policy; a later catalog import must respect Admin overrides.
      await importGroupMaster(db);
      const importedBalita = (await db.query('SELECT id FROM "group" WHERE group_type_id=$1 AND id<>$2 ORDER BY id LIMIT 1',
        [balita, groupId])).rows[0].id as string;
      const customBalita = {include_officers: true, split_officers: true, track_companions: false, child_class: true, version: 1};
      const customKecil = {include_officers: true, split_officers: false, track_companions: true, child_class: true, version: 1};
      await db.query(`INSERT INTO group_type_attendance_policy(type_id,include_officers,split_officers,track_companions,child_class,version)
        VALUES ($1,true,true,false,true,1),($2,true,false,true,true,1)`, [balita, kecil]);
      assert.deepEqual(await effective(importedBalita), customBalita);

      // The regular importer drops its temporary staging tables at commit. Here one outer
      // rollback protects the whole upgrade, so finish the first staging cycle explicitly.
      await db.query("DROP TABLE pg_temp.sk_import_group_type, pg_temp.sk_import_group");
      await importGroupMaster(db);
      assert.deepEqual(await effective(importedBalita), customBalita);
      assert.deepEqual(await effective(groupId), customBalita);
      await db.query('UPDATE "group" SET group_type_id=$2 WHERE id=$1', [groupId, kecil]);
      assert.deepEqual(await effective(groupId), customKecil);
      assert.deepEqual(await oldRows(), before);
    } finally {
      try { await db.query("ROLLBACK"); } finally { db.release(); }
    }
  } finally {
    await pool.end();
  }
});
