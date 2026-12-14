import type { PoolClient } from "pg";

// Both callers check their local _test database before preparing test data.
export async function prepareOfficialPolicy(db: Pick<PoolClient, "query">, typeId: string, actorId: string) {
  const inserted = await db.query(`INSERT INTO group_type(id,group_type_name) VALUES($1,$2)
    ON CONFLICT(id) DO NOTHING RETURNING id`, [typeId, "Kelas uji " + typeId]);
  const saved = (await db.query("SELECT * FROM group_type_attendance_policy WHERE type_id=$1", [typeId])).rows[0];
  const initial = (await db.query<{version:number; include_officers:boolean; track_companions:boolean}>(
    "SELECT version,include_officers,track_companions FROM group_type_attendance_settings WHERE type_id=$1", [typeId])).rows[0];
  return {
    initial,
    async restore() {
      await db.query("DELETE FROM group_history WHERE actor_id=$1 AND type_id=$2 AND action='setAttendancePolicy'", [actorId,typeId]);
      if (saved) {
        await db.query(`UPDATE group_type_attendance_policy SET child_class=$2,track_companions=$3,
          include_officers=$4,split_officers=$5,version=$6 WHERE type_id=$1`,
          [typeId,saved.child_class,saved.track_companions,saved.include_officers,saved.split_officers,saved.version]);
      } else {
        await db.query("DELETE FROM group_type_attendance_policy WHERE type_id=$1", [typeId]);
      }
      if (inserted.rowCount) await db.query("DELETE FROM group_type WHERE id=$1", [typeId]);
    },
  };
}
