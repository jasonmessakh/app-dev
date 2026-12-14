import type { PoolClient } from "pg";
import catalog from "../../data/import/sk-group-master.json";

const masters = [
  {
    table: "group_type", items: catalog.types, name: "group_type_name",
    columns: ["id", "created_at", "group_type_name", "group_type_parent_id", "is_parent", "group_type_sorting"],
    corrections: ["group_type_parent_id"],
  },
  {
    table: "group", items: catalog.groups, name: "group_name",
    columns: ["id", "created_at", "group_name", "group_description", "group_type_id", "foto_group",
      "info_group", "ketua_group", "group_sorting", "jumlah_pertemuan", "is_active"],
    corrections: ["group_name", "group_type_id", "foto_group", "is_active"],
  },
] as const;

type Result = { table: string; inserted: number; corrected: number; differentIds: string[] };

/** Must run in the caller's transaction. Only identifiers from the static definitions above enter SQL. */
export async function importGroupMaster(client: PoolClient): Promise<Result[]> {
  await client.query('LOCK TABLE group_type, "group" IN SHARE ROW EXCLUSIVE MODE');
  const result: Result[] = [];
  for (const master of masters) {
    const table = '"' + master.table + '"';
    const stage = "sk_import_" + master.table;
    const cols = master.columns.join(", ");
    // The JSON timestamp is a UTC wall time in the target timestamp-without-time-zone column.
    await client.query(`CREATE TEMP TABLE ${stage} ON COMMIT DROP AS
      SELECT src.*, doc->'legacy' AS legacy
      FROM jsonb_array_elements($1::jsonb) doc
      CROSS JOIN LATERAL jsonb_populate_record(NULL::${table}, doc) src`, [JSON.stringify(master.items)]);

    // A name match can indicate a local copy with memberships. Never merge by its label.
    const normalized = (alias: string) => `lower(regexp_replace(trim(${alias}.${master.name}), '[[:space:]]+', ' ', 'g'))`;
    const collision = await client.query<{ id: string; existing_id: string }>(`
      SELECT s.id, d.id AS existing_id FROM ${stage} s JOIN ${table} d
        ON ${normalized("s")} = ${normalized("d")} AND s.id <> d.id
        ${master.table === "group" ? "AND (d.group_type_id=s.group_type_id OR d.group_type_id::text=s.legacy->>'group_type_id')" : ""}
      WHERE NOT EXISTS (SELECT 1 FROM ${table} own WHERE own.id=s.id)
      ORDER BY s.id, d.id LIMIT 1`);
    if (collision.rows.length) {
      const { id, existing_id } = collision.rows[0];
      throw Error(`Impor ${master.table} memerlukan rekonsiliasi nama. UUID sumber ${id}, UUID lokal ${existing_id}.`);
    }
    const inserted = await client.query(`INSERT INTO ${table} (${cols}) SELECT ${cols}
      FROM ${stage} ON CONFLICT (id) DO NOTHING`);

    // Each approved correction applies only to its exported value for this exact UUID.
    // An explicit admin edit takes precedence even when its value happens to match legacy data.
    const managedFields: Record<string, string> = {
      group_name: "editGroup", group_type_id: "editGroup", is_active: "setGroupActive",
    };
    const matchesLegacy = (field: string) => {
      const action = master.table === "group" && managedFields[field];
      const unmanaged = action ? ` AND NOT EXISTS (SELECT 1 FROM group_history h
        WHERE h.group_id=d.id AND h.action='${action}')` : "";
      return `(s.legacy ? '${field}' AND to_jsonb(d)->'${field}' = s.legacy->'${field}'${unmanaged})`;
    };
    const assignments = master.corrections.map(f => `${f}=CASE WHEN ${matchesLegacy(f)} THEN s.${f} ELSE d.${f} END`);
    const needsCorrection = master.corrections.map(f => `(${matchesLegacy(f)} AND d.${f} IS DISTINCT FROM s.${f})`);
    const corrected = await client.query(`UPDATE ${table} d SET ${assignments.join(", ")} FROM ${stage} s
      WHERE d.id=s.id AND (${needsCorrection.join(" OR ")})`);
    const fields = (alias: string) => master.columns.map(f => alias + "." + f).join(", ");
    const differences = await client.query<{ id: string }>(`SELECT s.id FROM ${stage} s JOIN ${table} d ON d.id=s.id
      WHERE ROW(${fields("s")}) IS DISTINCT FROM ROW(${fields("d")}) ORDER BY s.id`);
    result.push({ table: master.table, inserted: inserted.rowCount ?? 0, corrected: corrected.rowCount ?? 0,
      differentIds: differences.rows.map(row => row.id) });
  }
  return result;
}
