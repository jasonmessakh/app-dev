import { db } from "./index";
import { hrDepartment, hrLeaveType } from "./schema-hr";

import { DEPT, TYPES } from "./reference-data";

async function main() {
  await db.insert(hrDepartment).values(DEPT).onConflictDoNothing();
  await db.insert(hrLeaveType).values(TYPES).onConflictDoNothing();
  console.log(`Seed HR selesai: ${DEPT.length} departemen, ${TYPES.length} jenis cuti/izin/sakit.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
