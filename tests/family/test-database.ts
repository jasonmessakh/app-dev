import assert from "node:assert/strict";
import type { Pool } from "pg";

export const localHosts = new Set(["127.0.0.1", "localhost", "[::1]"]);

export async function requireTestDatabase(pool: Pool) {
  const url = new URL(process.env.DATABASE_URL ?? "postgres://invalid/invalid");
  assert.ok(["postgres:", "postgresql:"].includes(url.protocol) && localHosts.has(url.hostname)
    && /^\/[\w-]+_test$/.test(url.pathname), "Gunakan PostgreSQL lokal berakhiran _test.");
  const result = await pool.query<{ name: string }>("SELECT current_database() AS name");
  assert.equal(result.rows[0].name, url.pathname.slice(1));
}
