import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { ktbKelompokTypeId } from "./ktb-membership";
import { db } from "../db";
import { group, groupType } from "../db/schema";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function readGroupIds(value: unknown): string[] | null {
  if (!Array.isArray(value) || !value.length) return null;
  const ids = new Set<string>();
  for (const id of value) {
    if (typeof id !== "string" || !uuid.test(id)) return null;
    ids.add(id.toLowerCase());
  }
  return [...ids];
}

export type GroupAudience = "parent" | "child";

// UUID master dari yayasan. Urutan di sini adalah urutan tipe pada biodata.
export const registrationTypeIds: Record<GroupAudience, readonly string[]> = {
  parent: [
    ktbKelompokTypeId,
    "ffe8e24c-d752-4cba-8a2f-0e3c4b126797", // KBK 1
    "684c6c39-1696-402d-a4d1-4aefe140b7a1", // KBK 2
    "a3617ca2-bd7c-4838-8c3e-d86e4f97b0d1", // SK Turra Orangtua
  ],
  child: [
    "9d34d017-c04f-4d81-b670-d7ab6d2068cd", // SK Anak Balita
    "bd5ba3eb-9315-4d77-9e55-f34e6cf6602c", // SK Anak Kecil
    "c765e554-95c6-4a54-a250-c0bdaff60716", // SK Anak Besar
  ],
};

export function isRegistrationTypeAllowed(audience: GroupAudience, typeId: string | null | undefined) {
  return typeId != null && registrationTypeIds[audience].includes(typeId);
}

export async function listRegistrationGroups() {
  const typeIds = [...registrationTypeIds.parent, ...registrationTypeIds.child];
  const rows = await db.select({
    id: group.id,
    name: sql<string>`coalesce(nullif(trim(${group.groupName}), ''), 'Grup tanpa nama')`,
    typeId: groupType.id,
    typeName: sql<string>`coalesce(nullif(trim(${groupType.groupTypeName}), ''), 'Jenis grup')`,
  }).from(group).innerJoin(groupType, eq(group.groupTypeID, groupType.id))
    .where(and(eq(group.isActive, true), inArray(groupType.id, typeIds)))
    .orderBy(sql`case when ${group.groupSorting} > 0 then ${group.groupSorting} end asc nulls last`,
      asc(group.groupName), asc(group.id));
  return (["parent", "child"] as const).flatMap(audience => registrationTypeIds[audience].flatMap(typeId =>
    rows.filter(g => g.typeId === typeId).map(g => ({ ...g, audience }))));
}

export type RegistrationGroup = Awaited<ReturnType<typeof listRegistrationGroups>>[number];
