import { db } from "./index";
import { role, skCabang } from "./schema-core";

import { ROLES, CABANG } from "./reference-data";

async function main() {
  await db.insert(role).values(ROLES).onConflictDoNothing();
  await db.insert(skCabang).values(CABANG).onConflictDoNothing();
  console.log(`Seed inti selesai: ${ROLES.length} peran, ${CABANG.length} cabang SK.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
