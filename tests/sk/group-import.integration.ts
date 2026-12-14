import assert from "node:assert/strict";
import { test } from "node:test";
import { Pool } from "pg";
import catalog from "../../data/import/sk-group-master.json";
import { importGroupMaster } from "../../src/db/import-group-master";

test("impor master resmi atomik, menjaga relasi dan perubahan lokal", async () => {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(url.pathname.endsWith("_test"), "Arahkan ke database uji berakhiran _test.");
  const pool = new Pool({ connectionString: url.href });
  const client = await pool.connect();
  const count = async (table: '"group"' | 'group_type') => (await client.query(`SELECT count(*)::int n FROM ${table}`)).rows[0].n;
  async function run(dryRun = false) {
    await client.query("BEGIN");
    try {
      const result = await importGroupMaster(client);
      await client.query(dryRun ? "ROLLBACK" : "COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
  try {
    assert.equal((await client.query("SELECT current_database() AS name")).rows[0].name, url.pathname.slice(1));
    await client.query(`CREATE TEMP TABLE group_type (LIKE public.group_type INCLUDING ALL);
      CREATE TEMP TABLE "group" (LIKE public."group" INCLUDING ALL);
      ALTER TABLE "group" ADD FOREIGN KEY (group_type_id) REFERENCES group_type(id);
      SET TIME ZONE 'Asia/Jakarta'`);
    const dry = await run(true);
    assert.deepEqual(dry.map(r => r.inserted), [31, 114]);
    assert.equal(await count("group_type"), 0);
    assert.equal(await count('"group"'), 0);

    const imported = await run();
    assert.deepEqual(imported, dry);
    assert.equal(await count("group_type"), 31);
    assert.equal(await count('"group"'), 114);
    const stats = await client.query(`SELECT count(*) FILTER (WHERE is_active)::int AS active,
      count(*) FILTER (WHERE NOT is_active)::int AS inactive FROM "group"`);
    assert.deepEqual(stats.rows, [{ active: 96, inactive: 18 }]);
    const teacher = catalog.groups.find(g => g.group_name === "SK Guru-Online")!;
    const readTeacher = async () => (await client.query(`SELECT gt.group_type_name, g.group_sorting,
      extract(epoch FROM (g.created_at AT TIME ZONE 'UTC')) * 1000 AS ms
      FROM "group" g JOIN group_type gt ON gt.id=g.group_type_id WHERE g.id=$1`, [teacher.id])).rows[0];
    assert.equal((await readTeacher()).group_type_name, "SK Guru");
    assert.equal(Number((await readTeacher()).ms), 1785122416527);
    assert.equal((await client.query("SELECT id FROM group_type WHERE group_type_parent_id=id")).rowCount, 0);
    const repeated = await run();
    assert.deepEqual(repeated.map(r => [r.inserted, r.corrected, r.differentIds]), [[0,0,[]],[0,0,[]]]);

    // Reconcile a known legacy type and preserve this operator's unrelated sorting edit.
    await client.query('UPDATE "group" SET group_type_id=$1, group_sorting=999 WHERE id=$2', [teacher.legacy!.group_type_id, teacher.id]);
    const inactive = catalog.groups.find(g => !g.is_active)!;
    await client.query('UPDATE "group" SET is_active=NULL WHERE id=$1', [inactive.id]);
    const root = catalog.types.find(t => t.group_type_name === "Yayasan Eunike")!;
    await client.query('UPDATE group_type SET group_type_parent_id=id WHERE id=$1', [root.id]);
    const reconciled = await run();
    assert.deepEqual(reconciled.map(r => r.corrected), [1, 2]);
    assert.deepEqual(reconciled[1].differentIds, [teacher.id]);
    assert.equal((await readTeacher()).group_type_name, "SK Guru");
    assert.equal((await readTeacher()).group_sorting, 999);

    // A subsequent catalogue import must respect local type and archive decisions.
    await client.query("CREATE TEMP TABLE group_history(group_id uuid, action text)");
    await client.query("INSERT INTO group_history VALUES($1, 'editGroup'),($1, 'setGroupActive')", [teacher.id]);
    await client.query('UPDATE "group" SET group_type_id=$1, is_active=false WHERE id=$2', [teacher.legacy!.group_type_id, teacher.id]);
    await client.query("UPDATE group_type SET is_active=false WHERE id=$1", [teacher.legacy!.group_type_id]);
    const protectedImport = await run();
    assert.equal(protectedImport[1].corrected, 0);
    assert.deepEqual(protectedImport[1].differentIds, [teacher.id]);
    const retained = await client.query(`SELECT g.group_type_id, g.is_active AS group_active, t.is_active AS type_active
      FROM "group" g JOIN group_type t ON t.id = g.group_type_id WHERE g.id=$1`, [teacher.id]);
    assert.deepEqual(retained.rows, [{group_type_id: teacher.legacy!.group_type_id, group_active: false, type_active: false}]);

    await client.query(`TRUNCATE "group",group_type`);
    // A divergent local UUID for the same group prevents a second copy and rolls back type inserts.
    const targetType = catalog.types.find(t => t.id === teacher.legacy!.group_type_id)!;
    await client.query("INSERT INTO group_type(id,group_type_name) VALUES($1,$2)", [targetType.id, targetType.group_type_name]);
    await client.query('INSERT INTO "group"(group_name,group_type_id) VALUES($1,$2)', [teacher.group_name.toLowerCase(), targetType.id]);
    await assert.rejects(run(), /rekonsiliasi nama/);
    assert.equal(await count("group_type"), 1);
    assert.equal(await count('"group"'), 1);
  } finally {
    client.release();
    await pool.end();
  }
});
