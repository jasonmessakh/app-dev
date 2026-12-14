import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";

test("0005 mempertahankan durasi dan saldo lama serta memperbarui bobot rekap", async () => {
  const url = process.env.DATABASE_URL;
  assert.ok(url && new URL(url).pathname.endsWith("_test"), "Gunakan basis data PostgreSQL berakhiran _test.");
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL search_path = pg_temp");
    await client.query(`
      CREATE TEMP TABLE hr_leave_type(active boolean, half_day boolean);
      CREATE TEMP TABLE hr_request(
        id int, source text, segment text, fraction numeric, start_date date, end_date date,
        CONSTRAINT hr_request_fraction_ck CHECK (fraction IN (0.5, 1)),
        CONSTRAINT hr_request_segment_ck CHECK (segment IN ('FULL','AM','PM'))
      );
      CREATE TEMP TABLE hr_request_day(request_id int, fraction numeric);
      CREATE TEMP TABLE hr_allocation(request_id int, amount numeric);
      INSERT INTO hr_leave_type VALUES (true, false);
      INSERT INTO hr_request VALUES
        (1, 'PERSONAL', 'AM', 0.5, '2027-02-01', '2027-02-01'),
        (2, 'PERSONAL', 'PM', 0.5, '2027-02-02', '2027-02-02'),
        (3, 'MANDATORY', 'FULL', 1, '2027-02-03', '2027-02-03');
      INSERT INTO hr_request_day VALUES (1, 0.5), (2, 0.5), (3, 1);
      INSERT INTO hr_allocation VALUES (2, 0.5);
    `);
    const sql = await readFile("drizzle/0005_hr_request_durations.sql", "utf8");
    await client.query(sql);
    const types = await client.query("SELECT half_day, two_hours, four_hours, full_day FROM hr_leave_type");
    assert.deepEqual(types.rows, [{ half_day: false, two_hours: false, four_hours: false, full_day: true }]);
    const days = await client.query("SELECT fraction::float8 AS n FROM hr_request_day ORDER BY request_id");
    assert.deepEqual(days.rows.map(d => d.n), [1, 0.5, 1]);
    const durations = await client.query("SELECT fraction::float8 AS n FROM hr_request ORDER BY id");
    assert.deepEqual(durations.rows.map(d => d.n), [0.5, 0.5, 1]);
    const allocations = await client.query("SELECT amount::float8 AS n FROM hr_allocation");
    assert.deepEqual(allocations.rows, [{ n: 0.5 }]);
    await client.query(`INSERT INTO hr_request VALUES
      (4,'PERSONAL','H2',0.25,'2027-02-01','2027-02-01'),
      (5,'PERSONAL','H4',0.5,'2027-02-01','2027-02-01')`);
    await assert.rejects(client.query("UPDATE hr_request SET end_date = '2027-02-02' WHERE id = 4"),
      { code: "23514", constraint: "hr_request_hours_ck" });
  } finally {
    try { await client.query("ROLLBACK"); } finally { await client.end(); }
  }
});
