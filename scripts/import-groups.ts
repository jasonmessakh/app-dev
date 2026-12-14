import { Pool } from "pg";
import { importGroupMaster } from "../src/db/import-group-master";

async function main() {
  if (!process.env.DATABASE_URL) throw Error("DATABASE_URL wajib tersedia.");
  if (process.argv.slice(2).some(arg => arg !== "--check")) throw Error("Opsi yang tersedia: --check.");
  const dryRun = process.argv.includes("--check");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await importGroupMaster(client);
      await client.query(dryRun ? "ROLLBACK" : "COMMIT");
      console.log(dryRun ? "Simulasi impor selesai (rollback)." : "Impor master grup selesai.");
      for (const { table, inserted, corrected, differentIds } of result) {
        console.log(`${table}: ${inserted} baru, ${corrected} dikoreksi, ${differentIds.length} berbeda dari ekspor.`);
        if (differentIds.length) console.log("Periksa nilai lokal pada UUID:", differentIds.join(", "));
      }
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}
main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });
