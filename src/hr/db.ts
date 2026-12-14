import { Pool, types, type PoolClient } from "pg";
types.setTypeParser(1082, (v) => v);
types.setTypeParser(1700, Number);
const globalDb = globalThis as unknown as { eunikePool?: Pool };
export const pool =
  globalDb.eunikePool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    connectionTimeoutMillis: 5000,
  });
if (process.env.NODE_ENV !== "production") globalDb.eunikePool = pool;
export async function transaction<T>(work: (c: PoolClient) => Promise<T>) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const result = await work(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export type Db = Pick<PoolClient, "query">;
