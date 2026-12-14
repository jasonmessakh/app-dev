/**
 * Adopt the verified release schema even when a local installation previously generated
 * migrations inside a disposable container. Only missing objects and known additions are
 * installed. An incompatible existing object aborts the transaction.
 */
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool, type PoolClient } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { ROLES, CABANG, DEPT, TYPES } from "./reference-data";
import { role, skCabang } from "./schema-core";
import { hrDepartment } from "./schema-hr";
import { portalToProfile } from "../lib/portal-roles";
import { linkAccountProfile } from "./account-identity";

const quote = (name: string) => '"' + name.replaceAll('"', '""') + '"';
const journal = 'drizzle_eunike.__drizzle_migrations';
const knownAdditions = [
  ["auth_account", "active", "boolean NOT NULL DEFAULT true"],
  ["auth_account", "must_change_password", "boolean NOT NULL DEFAULT false"],
  ["auth_account", "profile_id", "uuid"],
  ["interview_schedule", "interviewer_profile_id", "uuid"],
];

async function catalog(c: PoolClient, ns: string) {
  const result = await c.query<{ key: string; shape: string }>(`
    SELECT 'c:'||t.relname||'.'||a.attname key,
      jsonb_build_array(format_type(a.atttypid,a.atttypmod),a.attnotnull,pg_get_expr(d.adbin,d.adrelid))::text shape
      FROM pg_attribute a JOIN pg_class t ON t.oid=a.attrelid
      JOIN pg_namespace n ON n.oid=t.relnamespace LEFT JOIN pg_attrdef d ON d.adrelid=t.oid AND d.adnum=a.attnum
      WHERE n.nspname=$1 AND t.relkind='r' AND a.attnum>0 AND NOT a.attisdropped
    UNION ALL SELECT 'k:'||t.relname||'.'||k.conname,pg_get_constraintdef(k.oid)
      FROM pg_constraint k JOIN pg_class t ON t.oid=k.conrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname=$1
    UNION ALL SELECT 'i:'||t.relname||'.'||x.relname,
      jsonb_build_array(i.indisunique,i.indisvalid,substring(pg_get_indexdef(x.oid) from ' USING .*'))::text
      FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid JOIN pg_class x ON x.oid=i.indexrelid
      JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname=$1
    UNION ALL SELECT 'e:'||t.typname,string_agg(e.enumlabel,',' ORDER BY e.enumsortorder)
      FROM pg_type t JOIN pg_enum e ON e.enumtypid=t.oid JOIN pg_namespace n ON n.oid=t.typnamespace
      WHERE n.nspname=$1 GROUP BY t.typname`, [ns]);
  return new Map(result.rows.map(row => [row.key,row.shape]));
}

async function installObjects(c: PoolClient, sql: string) {
  const shadow = "eunike_check_" + randomUUID().replaceAll("-", "");
  await c.query("SAVEPOINT inspect_reference");
  await c.query(`CREATE SCHEMA ${quote(shadow)}`);
  await c.query(`SET LOCAL search_path TO ${quote(shadow)}`);
  await c.query(sql.replaceAll('"public".', quote(shadow) + "."));
  const expected = await catalog(c, shadow);
  await c.query("ROLLBACK TO SAVEPOINT inspect_reference");
  await c.query("SET LOCAL search_path TO public");
  const existing = await catalog(c, "public");
  const statements = sql.split("--> statement-breakpoint").map(s => s.trim()).filter(Boolean);
  for (const s of statements) {
    if (s.startsWith("CREATE TYPE ")) {
      if (!existing.has("e:role_kelompok")) await c.query(s);
    } else if (s.startsWith("CREATE TABLE ")) {
      await c.query(s.replace("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS "));
    }
  }
  for (const [table, column, definition] of knownAdditions) {
    await c.query(`ALTER TABLE ${quote(table)} ADD COLUMN IF NOT EXISTS ${quote(column)} ${definition}`);
  }
  for (const s of statements) {
    const fk = s.match(/^ALTER TABLE "([^"]+)" ADD CONSTRAINT "([^"]+)"/);
    if (fk) {
      // PostgreSQL identifiers in this schema are ASCII; server names are at most 63 bytes.
      if (!existing.has("k:" + fk[1] + "." + fk[2].slice(0,63))) await c.query(s);
    } else if (/^CREATE (UNIQUE )?INDEX /.test(s)) {
      await c.query(s.replace("INDEX ", "INDEX IF NOT EXISTS "));
    } else if (!/^CREATE (TABLE|TYPE) /.test(s)) {
      throw new Error("Pernyataan di luar migrasi aditif yang dikenal.");
    }
  }
  const actual = await catalog(c, "public");
  const mismatch = Array.from(expected).filter(([key,shape]) => actual.get(key) !== shape).map(([key]) => key);
  if (mismatch.length) throw new Error("Struktur lokal berbeda. Tidak diterapkan: " + mismatch.join(", "));
}

async function initializeData(c: PoolClient) {
  // If an account already went through role migration, an absent role can be a revocation.
  // Keep those decisions even if an old boolean flag is still true.
  await c.query(`CREATE TEMP TABLE eunike_managed_profile ON COMMIT DROP AS
    SELECT profile_id FROM profile_role UNION SELECT profile_id FROM auth_account WHERE profile_id IS NOT NULL`);
  const db = drizzle(c);
  await db.insert(role).values(ROLES).onConflictDoNothing();
  await db.insert(skCabang).values(CABANG).onConflictDoNothing();
  await db.insert(hrDepartment).values(DEPT).onConflictDoNothing();
  // This step runs against migration 0000, before later duration columns exist.
  for (const t of TYPES) {
    await c.query(
      `INSERT INTO hr_leave_type(id,name,category,active,deduction,max_days)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [t.id, t.name, t.category, t.active, t.deduction, t.maxDays],
    );
  }
  const accounts = await c.query("SELECT id FROM auth_account ORDER BY id");
  for (const { id } of accounts.rows) await linkAccountProfile(c, id);
  // Import legacy role flags once; re-running the release must never re-grant a revoked role.
  const flags = {
    is_member:"anggota", is_role_child:"anak", is_role_interviewer:"pewawancara",
    is_role_karyawan:"karyawan", is_role_atasan1:"atasan_1", is_role_atasan2:"atasan_2",
    is_role_hrd:"hrd", is_role_finance:"finance", is_role_konselor:"konselor",
    is_role_konselor_admin:"konselor_admin", is_role_admin:"admin_bpe", is_role_super_admin:"superadmin",
  };
  for (const [field,code] of Object.entries(flags)) {
    await c.query(`INSERT INTO profile_role(profile_id,role_code) SELECT id,$1 FROM profile
      WHERE ${quote(field)} IS TRUE AND id NOT IN (SELECT profile_id FROM eunike_managed_profile) ON CONFLICT DO NOTHING`, [code]);
  }
  await c.query(`INSERT INTO profile_role(profile_id,role_code)
    SELECT a.profile_id,m.code FROM auth_account a CROSS JOIN
    jsonb_each_text($1::jsonb) m(old,code)
    WHERE a.roles ? m.old AND a.profile_id NOT IN (SELECT profile_id FROM eunike_managed_profile) ON CONFLICT DO NOTHING`, [JSON.stringify(portalToProfile)]);
  await c.query(`UPDATE interview_schedule s SET interviewer_profile_id=a.profile_id FROM auth_account a
    WHERE s.interviewer_id=a.id AND s.interviewer_profile_id IS NULL`);
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL wajib tersedia.");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const c = await pool.connect();
  const checkOnly = process.argv.includes("--check");
  try {
    const history = JSON.parse(await readFile("drizzle/meta/_journal.json","utf8"));
    const baseline = history.entries[0];
    const sql = await readFile(`drizzle/${baseline.tag}.sql`,"utf8");
    const hash = createHash("sha256").update(sql).digest("hex");
    await c.query("BEGIN");
    await c.query("SELECT pg_advisory_xact_lock(721146)");
    await c.query("CREATE SCHEMA IF NOT EXISTS drizzle_eunike");
    await c.query(`CREATE TABLE IF NOT EXISTS ${journal}(id serial PRIMARY KEY,hash text NOT NULL,created_at bigint)`);
    const applied = await c.query(`SELECT hash FROM ${journal} WHERE created_at=$1`, [baseline.when]);
    if (applied.rowCount && applied.rows[0].hash !== hash) throw new Error("Checksum migrasi berbeda.");
    if (!applied.rowCount) {
      await installObjects(c, sql);
      await c.query(await readFile("drizzle/hr-view.sql", "utf8"));
      await c.query(await readFile("drizzle/hr-directory.sql", "utf8"));
      await initializeData(c);
      await c.query(`INSERT INTO ${journal}(hash,created_at) VALUES($1,$2)`, [hash,baseline.when]);
    }
    if (checkOnly) {
      // Use the conversion table from the actual migration so this check cannot drift from deployment.
      const statusMigration = await readFile("drizzle/0002_profile_group_status.sql", "utf8");
      const inventory = statusMigration.split("--> statement-breakpoint")
        .find(statement => statement.trimStart().startsWith("CREATE TEMP TABLE eunike_0002_group_status "));
      if (!inventory) throw new Error("Definisi pemeriksaan status keanggotaan tidak ditemukan.");
      await c.query(inventory);
      const counts = await c.query("SELECT original, canonical, total FROM eunike_0002_group_status ORDER BY original NULLS FIRST");
      console.log("Inventaris status keanggotaan", JSON.stringify(counts.rows));
      if (counts.rows.some(row => !row.canonical)) {
        throw new Error("Ada status profile_group kosong atau belum dipetakan. Periksa relasinya dan tentukan status sebelum migrasi.");
      }
    }
    await c.query(checkOnly ? "ROLLBACK" : "COMMIT");
    if (!checkOnly && history.entries.length > 1) {
      // Drizzle reads its journal before its transaction. Serialize that read with the following writes.
      await c.query("SELECT pg_advisory_lock(721146)");
      try {
        await migrate(drizzle(c), { migrationsFolder: "drizzle", migrationsSchema: "drizzle_eunike" });
      } finally {
        await c.query("SELECT pg_advisory_unlock(721146)");
      }
    }
    console.log(checkOnly ? "Pemeriksaan migrasi selesai (rollback)." : "Migrasi inti dan HR selesai.");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}
main().catch(e => { console.error("Migrasi dihentikan:", e.cause?.message ?? e.message); process.exitCode = 1; });
