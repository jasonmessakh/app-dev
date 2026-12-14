import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "./index";
import { authAccount } from "./schema-auth";
import { group, registrationSK } from "./schema";
import { insertEmployees } from "./demo/employees";
import { cases, employees, demoGroupIds, demoId } from "./demo/fixtures";
import { insertRegistrations } from "./demo/registrations";
import { insertDemoAdmin } from "./demo/admin";
import { insertDemoGroups } from "./demo/groups";
import { insertDemoHr } from "./demo/hr";

async function main() {
  if (!process.env.DATABASE_URL) throw Error("Arahkan DATABASE_URL ke database demo atau tes.");
  return db.transaction(async tx => {
    const [destination] = await tx.execute<{ name: string }>(sql`select current_database() as name`);
    if (!/_(demo|test)$/.test(destination.name)) throw Error("Data contoh hanya untuk database berakhiran _demo atau _test.");
    await tx.execute(sql`select pg_advisory_xact_lock(20270410)`);
    const accounts = await tx.select({ id: authAccount.id }).from(authAccount)
      .where(inArray(authAccount.id, employees.map((_, i) => demoId("account", i+1))));
    const registrations = await tx.select({ id: registrationSK.id }).from(registrationSK)
      .where(inArray(registrationSK.id, cases.map((_, i) => demoId("registration", i+1))));
    const installed = accounts.length === employees.length && registrations.length === cases.length;
    if (!installed && (accounts.length || registrations.length)) throw Error("Sebagian identitas demo sudah ada. Instalasi dibatalkan tanpa menimpa data.");
    if (installed) {
      const [admin] = await tx.select({ id: authAccount.id }).from(authAccount)
        .where(eq(authAccount.id, demoId("account", 1000)));
      if (admin) return "Paket testing 2027 sudah terpasang. Data latihan dipertahankan.";
      throw Error("Basis ini berisi demo lama. Gunakan database demo baru untuk paket lengkap.");
    }
    const [occupied] = await tx.execute<{ busy: boolean }>(sql`
      SELECT EXISTS(SELECT 1 FROM auth_account) OR EXISTS(SELECT 1 FROM registration_sk)
        OR EXISTS(SELECT 1 FROM profile) OR EXISTS(SELECT 1 FROM hr_request)
        OR EXISTS(SELECT 1 FROM hr_policy) OR EXISTS(SELECT 1 FROM hr_calendar_year)
        OR EXISTS(SELECT 1 FROM absensi_sesi) AS busy`);
    if (occupied.busy) throw Error("Paket testing membutuhkan database latihan baru yang hanya berisi master.");
    const ids = Object.values(demoGroupIds);
    const available = await tx.select({ id: group.id }).from(group)
      .where(and(inArray(group.id, ids), eq(group.isActive, true)));
    if (available.length !== ids.length) throw Error("Impor master dengan npm run db:import:groups dan periksa grup latihan yang aktif.");
    const directory = await insertEmployees(tx);
    await insertRegistrations(tx, directory);
    await insertDemoAdmin(tx);
    await insertDemoGroups(tx);
    await insertDemoHr(tx);
    return "Paket testing 2027 tersedia. Buka docs/DEMO_TESTING_2027.md untuk login dan skenario.";
  });
}

main().then(console.log).catch(error => {
  console.error(error.cause?.message ?? error.message);
  process.exitCode = 1;
}).finally(() => db.$client.end());
