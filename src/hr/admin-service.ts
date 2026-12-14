import { readSort, type SortQuery } from "@/lib/admin-sort";
import { randomUUID } from "node:crypto";
import { pool, transaction } from "./db";
import { ensure, dateRange, today, type Actor, type Role } from "./domain";
import { hashPassword } from "../lib/password";
import { linkAccountProfile } from "../db/account-identity";
import { audit, getBalances, notify } from "./leave-service";
import { settleCorrectionDebt } from "./correction-balance";
export interface AccountInput {
  id?: string;
  name: string;
  email: string;
  code: string;
  department: string;
  manager: string;
  starts: string;
  ends?: string;
  password: string;
  roles: Role[];
  active: boolean;
}
export async function saveAccount(actor: Actor, x: AccountInput, preserveSuperadmin = false) {
  ensure(actor.roles.includes("SUPERADMIN"), "Akses admin diperlukan.");
  return transaction(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(721145)");
    const email = x.email.trim().toLowerCase();
    const old = x.id ? (await c.query(
      `SELECT d.*, e.starts_on, e.ends_on FROM hr_account_directory d
       LEFT JOIN hr_employee e ON e.id=d.employee_id WHERE d.id=$1`, [x.id],
    )).rows[0] : null;
    if (x.id) ensure(old, "Akun tidak ditemukan.");
    const startsOn: string = old?.starts_on ?? x.starts;
    const endsOn: string | null = x.ends === undefined ? (old?.ends_on ?? null) : x.ends || null;
    ensure(!endsOn || endsOn >= startsOn, "Tanggal akhir bekerja mendahului tanggal mulai.");
    if (preserveSuperadmin) {
      ensure(old, "Pilih akun dari direktori terlebih dahulu.");
      const operational = x.roles.filter(r => r !== "SUPERADMIN");
      x = { ...x, roles: old.roles.includes("SUPERADMIN") ? [...operational, "SUPERADMIN"] : operational };
    } else {
      ensure(x.roles.length, "Pilih minimal satu role.");
    }
    ensure(!x.roles.includes("KARYAWAN") || x.department, "Karyawan memerlukan departemen.");
    ensure(x.id !== actor.id || (x.active && x.roles.includes("SUPERADMIN")), "Anda tidak dapat mencabut akses admin sendiri.");
    if (old?.roles.includes("SUPERADMIN") && (!x.active || !x.roles.includes("SUPERADMIN"))) {
      const other = await c.query("SELECT id FROM hr_account_directory WHERE active AND 'SUPERADMIN'=ANY(roles) AND id<>$1", [old.id]);
      ensure(other.rowCount, "Minimal satu superadmin aktif harus tetap ada.");
    }
    if (!old || x.password) ensure(x.password.length >= 12, "Kata sandi awal atau pengganti minimal 12 karakter.");
    let accountId: string;
    if (old) {
      accountId = old.account_id;
      await c.query("UPDATE auth_account SET name=$2,email=$3,active=$4 WHERE id=$1", [accountId,x.name,email,x.active]);
      if (x.password) await c.query("UPDATE auth_account SET password_hash=$2,must_change_password=true WHERE id=$1", [accountId,hashPassword(x.password)]);
      if (x.password || !x.active || x.id !== actor.id) await c.query("DELETE FROM auth_session WHERE account_id=$1", [accountId]);
    } else {
      const insert = await c.query("INSERT INTO auth_account(name,email,active,must_change_password,password_hash) VALUES($1,$2,$3,true,$4) RETURNING id", [x.name,email,x.active,hashPassword(x.password)]);
      accountId = insert.rows[0].id;
    }
    const pid = await linkAccountProfile(c, accountId);
    const { rows: [person] } = await c.query("UPDATE profile SET full_name=$2,profile_email=$3 WHERE id=$1 RETURNING user_id", [pid,x.name,email]);
    await c.query('UPDATE "user" SET email=$2 WHERE id=$1', [person.user_id,email]);
    const { rows: [employee] } = await c.query(
      `INSERT INTO hr_employee(profile_id,code,starts_on,ends_on) VALUES($1,$2,$3,$4)
       ON CONFLICT(profile_id) DO UPDATE SET code=EXCLUDED.code,ends_on=EXCLUDED.ends_on,updated_at=now() RETURNING id`,
      [pid,x.code,startsOn,endsOn],
    );
    const eid: string = employee.id;
    if (x.manager) {
      const manager = await c.query("SELECT 1 FROM hr_account_directory WHERE employee_id=$1 AND active AND 'ATASAN_1'=ANY(roles)", [x.manager]);
      ensure(manager.rowCount, "Atasan harus aktif dan memiliki peran Atasan 1.");
      let current = x.manager;
      const seen = new Set<string>([eid]);
      while (current) {
        ensure(!seen.has(current), "Relasi atasan membentuk siklus.");
        seen.add(current);
        current = (await c.query("SELECT manager_id FROM hr_reporting_line WHERE employee_id=$1", [current])).rows[0]?.manager_id;
      }
    }
    const roles = [...new Set(x.roles.map(r => r.toLowerCase()))];
    await c.query("DELETE FROM profile_role WHERE profile_id=$1 AND role_code=ANY($2::text[]) AND NOT role_code=ANY($3::text[])",
      [pid, ["superadmin","karyawan","atasan_1","atasan_2","hrd"], roles]);
    await c.query("INSERT INTO profile_role(profile_id,role_code,granted_by) SELECT $1,code,$3 FROM unnest($2::text[]) code ON CONFLICT DO NOTHING", [pid,roles,actor.id]);
    // Legacy SK roles other than admin are independent of this HR assignment.
    if (!preserveSuperadmin && !x.roles.includes("SUPERADMIN")) await c.query("UPDATE auth_account SET roles=roles-'admin' WHERE id=$1", [accountId]);
    if (x.department) {
      await c.query(`INSERT INTO hr_assignment(employee_id,department_id,effective_on) VALUES($1,$2,$3)
        ON CONFLICT(employee_id,effective_on) DO UPDATE SET department_id=EXCLUDED.department_id`, [eid,x.department,old?.employee_id ? today() : x.starts]);
    }
    await c.query("DELETE FROM hr_reporting_line WHERE employee_id=$1", [eid]);
    if (x.manager) await c.query("INSERT INTO hr_reporting_line(employee_id,manager_id) VALUES($1,$2)", [eid,x.manager]);
    await audit(c, actor.id, old ? "ACCOUNT_UPDATED" : "ACCOUNT_CREATED", pid, { roles: x.roles, active: x.active });
    return pid;
  });
}

export async function savePolicy(
  actor: Actor,
  x: {
    department: string;
    year: number;
    free: number;
    mandatory: number;
    expiry: string;
  },
  dryRun = false,
) {
  ensure(actor.roles.includes("SUPERADMIN"), "Akses admin diperlukan.");
  ensure(
    x.expiry >= `${x.year}-12-31`,
    "Masa berlaku tidak boleh lebih awal dari akhir tahun hak.",
  );
  return transaction(async (c) => {
    await c.query("SAVEPOINT change_preview");
    const employees = (
      await c.query(
        "SELECT e.id FROM hr_employee e JOIN hr_account_directory u ON u.employee_id=e.id WHERE u.active AND e.starts_on<=$2 AND (e.ends_on IS NULL OR e.ends_on>=$3) AND 'KARYAWAN'=ANY(u.roles) AND (SELECT department_id FROM hr_assignment WHERE employee_id=e.id AND effective_on<=$2 ORDER BY effective_on DESC LIMIT 1)=$1 ORDER BY e.id FOR UPDATE OF e",
        [x.department, `${x.year}-12-31`, `${x.year}-01-01`],
      )
    ).rows;
    const previous = (
      await c.query(
        "SELECT * FROM hr_policy WHERE department_id=$1 AND year=$2",
        [x.department, x.year],
      )
    ).rows[0];
    if (previous && previous.expiry_date !== x.expiry) {
      const touched = await c.query(
        "SELECT id FROM hr_entitlement WHERE year=$1 AND employee_id=ANY($2::uuid[])",
        [x.year, employees.map((e) => e.id)],
      );
      ensure(
        !touched.rowCount,
        "Masa berlaku hak yang sudah diterbitkan dikunci. Gunakan koreksi terkontrol pada rilis berikutnya.",
      );
    }
    await c.query(
      "INSERT INTO hr_policy(id,department_id,year,free_quota,mandatory_quota,expiry_date,version) VALUES($1,$2,$3,$4,$5,$6,1) ON CONFLICT(department_id,year) DO UPDATE SET free_quota=EXCLUDED.free_quota,mandatory_quota=EXCLUDED.mandatory_quota,expiry_date=EXCLUDED.expiry_date,version=hr_policy.version+1",
      [randomUUID(), x.department, x.year, x.free, x.mandatory, x.expiry],
    );
    for (const emp of employees)
      for (const [bucket, quota] of [
        ["FREE", x.free],
        ["MANDATORY", x.mandatory],
      ] as const) {
        let ent = (
          await c.query(
            "SELECT * FROM hr_entitlement WHERE employee_id=$1 AND year=$2 AND bucket=$3",
            [emp.id, x.year, bucket],
          )
        ).rows[0];
        if (!ent) {
          ent = { id: randomUUID() };
          await c.query("INSERT INTO hr_entitlement(id,employee_id,year,bucket,usable_until) VALUES($1,$2,$3,$4,$5)", [
            ent.id,
            emp.id,
            x.year,
            bucket,
            bucket === "FREE" ? x.expiry : `${x.year}-12-31`,
          ]);
        }
        const given = Number(
          (
            await c.query(
              "SELECT COALESCE(sum(available_delta),0) value FROM hr_leave_ledger WHERE entitlement_id=$1 AND event IN ('GRANT','ADJUST')",
              [ent.id],
            )
          ).rows[0].value,
        );
        const delta = quota - given;
        const balance = (
          await c.query("SELECT * FROM hr_balance WHERE id=$1", [ent.id])
        ).rows[0];
        ensure(
          balance.available + delta >= 0,
          `Kuota baru lebih kecil dari hak yang terpakai/dicadangkan untuk pegawai ${emp.id}.`,
        );
        if (delta)
          await c.query(
            "INSERT INTO hr_leave_ledger(id,entitlement_id,event,available_delta,reason,actor_id) VALUES($1,$2,$3,$4,$5,$6)",
            [
              randomUUID(),
              ent.id,
              given ? "ADJUST" : "GRANT",
              delta,
              "Penerbitan kebijakan tahunan",
              actor.id,
            ],
          );
        if (bucket === "FREE") await settleCorrectionDebt(c, emp.id, ent.id, actor.id);
      }
    await audit(c, actor.id, "POLICY_APPLIED", `${x.department}/${x.year}`, {
      ...x,
      employees: employees.length,
    });
    if (dryRun) await c.query("ROLLBACK TO SAVEPOINT change_preview");
    return employees.length;
  });
}
export async function publishMandatory(
  actor: Actor,
  x: { department: string; year: number; dates: string[]; key: string },
  dryRun = false,
) {
  ensure(actor.roles.includes("SUPERADMIN"), "Akses admin diperlukan.");
  const dates = [...new Set(x.dates)].sort();
  ensure(dates.length > 0 && dates.length <= 31, "Pilih 1 sampai 31 tanggal.");
  for (const date of dates) {
    dateRange(date, date);
    ensure(
      Number(date.slice(0, 4)) === x.year,
      "Semua tanggal wajib berada pada tahun pilihan.",
    );
    ensure(
      date >= today(),
      "Penetapan wajib hanya untuk tanggal hari ini atau mendatang.",
    );
  }
  return transaction(async (c) => {
    await c.query("SAVEPOINT mandatory_preview");
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,1))", [x.key]);
    const old = await c.query("SELECT id FROM hr_mandatory_batch WHERE id=$1", [
      x.key,
    ]);
    if (old.rowCount) return 0;
    const calendar = (
      await c.query("SELECT * FROM hr_calendar_year WHERE year=$1", [x.year])
    ).rows[0];
    ensure(calendar?.verified, "Kalender tahun ini belum diverifikasi.");
    const people = (
      await c.query(
        "SELECT e.* FROM hr_employee e JOIN hr_account_directory u ON u.employee_id=e.id WHERE u.active AND 'KARYAWAN'=ANY(u.roles) ORDER BY e.id FOR UPDATE OF e",
      )
    ).rows;
    const holidays = (
      await c.query("SELECT * FROM hr_calendar_day WHERE date=ANY($1::date[])", [
        dates,
      ])
    ).rows;
    let count = 0;
    for (const emp of people) {
      const assignments = (
        await c.query(
          "SELECT a.*,d.off_days FROM hr_assignment a JOIN hr_department d ON d.id=a.department_id WHERE employee_id=$1 ORDER BY effective_on",
          [emp.id],
        )
      ).rows;
      const days = dates
        .filter((date) => {
          const a = assignments.filter((a) => a.effective_on <= date).at(-1);
          return (
            a?.department_id === x.department &&
            date >= emp.starts_on &&
            (!emp.ends_on || date <= emp.ends_on) &&
            !a.off_days.includes(new Date(date).getUTCDay()) &&
            !holidays.some(
              (h) =>
                h.date === date &&
                (!h.department_id || h.department_id === x.department),
            )
          );
        })
        .map((date) => ({
          date,
          department: x.department,
          amount: 1,
          reason: "Cuti wajib yayasan",
        }));
      if (!days.length) continue;
      const existing = (
        await c.query(
          "SELECT snapshot FROM hr_request WHERE employee_id=$1 AND status IN ('PENDING','APPROVED','CANCEL_REQUESTED') AND start_date<=$3 AND end_date>=$2",
          [emp.id, dates[0], dates.at(-1)],
        )
      ).rows;
      ensure(
        !existing.some((r) =>
          r.snapshot.days.some(
            (d: { date: string; amount: number }) =>
              d.amount > 0 && days.some((day) => day.date === d.date),
          ),
        ),
        "Ada konflik pengajuan. HRD perlu menyelesaikan konflik sebelum publikasi.",
      );
      const balance = (await getBalances(c, emp.id)).find(
        (b) => b.year === x.year && b.bucket === "MANDATORY",
      );
      ensure(
        balance && balance.available >= days.length,
        "Kuota wajib belum diterbitkan atau tidak cukup bagi salah satu pegawai.",
      );
      const id = randomUUID();
      await c.query(
        "INSERT INTO hr_request(id,employee_id,type_id,start_date,end_date,fraction,segment,reason,status,source,snapshot,idempotency_key) VALUES($1,$2,'ANNUAL',$3,$4,1,'FULL','Cuti wajib yayasan','APPROVED','MANDATORY',$5,$6)",
        [
          id,
          emp.id,
          days[0].date,
          days.at(-1)!.date,
          JSON.stringify({ days, total: days.length, batch: x.key }),
          randomUUID(),
        ],
      );
      for (const day of days)
        await c.query("INSERT INTO hr_request_day(id,request_id,employee_id,date,fraction,department_id) VALUES($1,$2,$3,$4,1,$5)", [
          randomUUID(),
          id,
          emp.id,
          day.date,
          x.department,
        ]);
      await c.query("INSERT INTO hr_allocation(id,request_id,entitlement_id,amount) VALUES($1,$2,$3,$4)", [
        randomUUID(),
        id,
        balance.id,
        days.length,
      ]);
      await c.query(
        "INSERT INTO hr_leave_ledger(id,entitlement_id,request_id,event,available_delta,used_delta,reason,actor_id) VALUES($1,$2,$3,'MANDATORY',$4,$5,'Penetapan wajib',$6)",
        [randomUUID(), balance.id, id, -days.length, days.length, actor.id],
      );
      await notify(c, emp.id, "Jadwal cuti wajib telah ditetapkan.", id);
      count++;
    }
    ensure(
      count > 0,
      "Tidak ada hari kerja atau karyawan yang memenuhi pilihan ini.",
    );
    await c.query(
      "INSERT INTO hr_mandatory_batch(id,department_id,year,dates,actor_id,created_at) VALUES($1,$2,$3,$4,$5,now())",
      [x.key, x.department, x.year, dates, actor.id],
    );
    await audit(c, actor.id, "MANDATORY_PUBLISHED", x.key, {
      count,
      dates,
      department: x.department,
    });
    if (dryRun) await c.query("ROLLBACK TO SAVEPOINT mandatory_preview");
    return count;
  });
}
const auditColumns = new Map([
  ["action", "lower(a.action)"], ["actor", "lower(COALESCE(p.full_name, 'Sistem'))"],
  ["entity", "a.entity_id"], ["time", "a.created_at"],
]);

export async function adminData(query: SortQuery = {}) {
  const { key, dir } = readSort(query);
  const column = auditColumns.get(key);
  const auditOrder = column ? `${column} ${dir === "desc" ? "DESC" : "ASC"} NULLS LAST, ` : "";
  const [policies, types, holidays, years, audits] =
    await Promise.all([
      pool.query("SELECT * FROM hr_policy ORDER BY year DESC,department_id"),
      pool.query("SELECT * FROM hr_leave_type ORDER BY category,name"),
      pool.query("SELECT * FROM hr_calendar_day ORDER BY date DESC"),
      pool.query("SELECT * FROM hr_calendar_year ORDER BY year DESC"),
      pool.query(
        `SELECT a.*,p.full_name FROM audit_log a LEFT JOIN profile p ON p.id=a.actor_id WHERE a.modul='hr' AND action IN ('ACCOUNT_CREATED','ACCOUNT_UPDATED','POLICY_APPLIED','CALENDAR_CHANGED','CALENDAR_VERIFIED','TYPE_CHANGED','MANDATORY_PUBLISHED') ORDER BY ${auditOrder}a.created_at DESC, a.id DESC LIMIT 100`,
      ),
    ]);
  return {
    policies: policies.rows,
    types: types.rows,
    holidays: holidays.rows,
    years: years.rows,
    audits: audits.rows,
  };
}
