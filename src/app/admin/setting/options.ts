import { asc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { setting } from "../../../db/schema";

/** Label pilihan dropdown per kategori (default: pilihan SK). */
export async function getOptions(category = "pilihan_sk") {
  const r = await db.select({ label: setting.label }).from(setting).where(eq(setting.category, category)).orderBy(asc(setting.sorting), asc(setting.label));
  return r.map((x) => x.label);
}
