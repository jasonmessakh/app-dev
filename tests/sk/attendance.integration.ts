import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { pool } from "../../src/hr/db";
import { attendanceRoster, saveAttendance } from "../../src/lib/attendance";

test("absensi SK bersama: cakupan sesi, pengulangan dan pengisian oleh dua petugas", async () => {
  assert.ok(new URL(process.env.DATABASE_URL || "").pathname.endsWith("_test"));
  const branch = randomUUID();
  const { rows: [actor] } = await pool.query("INSERT INTO auth_account(name,email,password_hash) VALUES('BPE tes',$1,'unused') RETURNING id", [branch + "@example.test"]);
  const { rows: [session] } = await pool.query("INSERT INTO attendance_session(title,starts_at,sk) VALUES('Pertemuan tes',now(),$1) RETURNING id", [branch]);
  const { rows } = await pool.query("INSERT INTO registration_sk(pilih_sk,status) VALUES ($1,'diterima'),($1,'diajukan'),($2,'diterima'),($1,'ditolak') RETURNING id", [branch, randomUUID()]);
  const [a, b, outside, rejected] = rows.map(row => row.id as string);
  function input(checked: string[], original: string[] = [], people: string[] = [a,b]) {
    const fd = new FormData();
    for (const id of people) {
      fd.append("reg", id);
      fd.set("initial_" + id, original.includes(id) ? "on" : "off");
      if (checked.includes(id)) fd.set("hadir_" + id, "on");
    }
    return fd;
  }
  const save = (fd: FormData) => saveAttendance(fd, session.id, actor.id);
  const present = async () => (await attendanceRoster(session.id))!.people.filter(row => row.hadir).map(row => row.id).sort();
  assert.deepEqual((await attendanceRoster(session.id))!.people.map(row => row.id).sort(), [a,b].sort());
  for (const invalid of [outside, rejected]) assert.equal(await save(input([a], [], [a,invalid])), false);
  assert.deepEqual(await present(), []);
  // Both operators loaded the empty roster on different devices.
  assert.deepEqual(await Promise.all([save(input([a])), save(input([b]))]), [true, true]);
  assert.deepEqual(await present(), [a,b].sort());
  assert.equal(await save(input([a])), true);
  assert.deepEqual(await present(), [a,b].sort());
  assert.equal(await save(input([b], [a,b])), true);
  assert.deepEqual(await present(), [b]);
  const result = await pool.query("SELECT count(*)::int AS n FROM attendance_record WHERE session_id=$1", [session.id]);
  assert.equal(result.rows[0].n, 2);
});
