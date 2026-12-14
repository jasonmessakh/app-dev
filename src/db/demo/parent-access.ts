import { sql } from "drizzle-orm";
import type { db } from "../index";
import { demoDomain, demoId } from "./fixtures";

export async function isDemoParentAccount(reader: Pick<typeof db, "execute">, registrationId: string, email: string) {
  const number = [9, 10].find(n => demoId("registration", n) === registrationId);
  if (!number) return false;
  const prefix = "sk" + String(number).padStart(2, "0");
  if (![prefix + ".ayah@" + demoDomain, prefix + ".ibu@" + demoDomain].includes(email)) return false;
  const [destination] = await reader.execute<{ name: string }>(sql`select current_database() as name`);
  return /_(demo|test)$/.test(destination.name);
}
