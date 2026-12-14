import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readProof } from "../../src/hr/proof-storage";
import { pool } from "../../src/hr/db";
import {
  adminData,
  saveAccount,
  savePolicy,
  publishMandatory,
} from "../../src/hr/admin-service";
import {
  preview,
  submit,
  decide,
  getBalances,
  expireBalances,
  type LeaveInput,
} from "../../src/hr/leave-service";
import {
  hrdRequests,
  personalBalance,
  personalRequests,
  personalStats,
  requestDetail,
  report,
  reportRoster,
  reviewCount,
  reviewQueue,
} from "../../src/hr/queries";
import type { Actor } from "../../src/hr/domain";
const db = new URL(process.env.DATABASE_URL || "postgres://invalid/invalid");
if (!db.pathname.endsWith("_test"))
  throw new Error(
    "Integration test requires a dedicated database whose name ends in _test.",
  );
after(async () => {
  await pool.end();
});
test("transaksi PostgreSQL, hak akses, laporan, cuti wajib dan konkurensi", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2030-10-15T03:00:00Z") });
  const {rows: [counts]} = await pool.query("SELECT (SELECT count(*) FROM auth_account)::int AS accounts, (SELECT count(*) FROM hr_employee)::int AS employees");
  assert.deepEqual(counts, { accounts: 0, employees: 0 }, "Gunakan database uji baru yang sudah dimigrasi dan masih kosong.");
  const pid = randomUUID(), eid = randomUUID();
  await pool.query('INSERT INTO "user"(id,email) VALUES($1,$2)',[pid,"admin@example.test"]);
  await pool.query("INSERT INTO profile(id,user_id,full_name) VALUES($1,$1,'Admin')",[pid]);
  await pool.query("INSERT INTO auth_account(email,name,password_hash,profile_id) VALUES($1,'Admin','unused',$2)",["admin@example.test",pid]);
  await pool.query("INSERT INTO hr_employee(id,profile_id,code,starts_on) VALUES($1,$2,'ADMIN','2020-01-01')",[eid,pid]);
  await pool.query("INSERT INTO profile_role(profile_id,role_code) VALUES($1,'superadmin')",[pid]);
  const admin: Actor = {
    id: pid,
    employee_id: eid,
    full_name: "Admin",
    roles: ["SUPERADMIN"],
    must_change_password: false,
  };
  async function account(
    code: string,
    department: string,
    roles: Actor["roles"],
    manager = "",
    starts = "2020-01-01",
  ) {
    const id = await saveAccount(admin, {
      name: code,
      email: code.toLowerCase() + "@example.test",
      code,
      department,
      manager,
      starts,
      password: "Only-an-automated-test-password",
      roles,
      active: true,
    });
    const employee = (
      await pool.query(
        "SELECT e.id FROM hr_employee e WHERE e.profile_id=$1",
        [id],
      )
    ).rows[0].id;
    return {
      id,
      employee_id: employee,
      full_name: code,
      roles,
      must_change_password: false,
    } as Actor & {employee_id:string};
  }
  const manager = await account("ATASAN", "EUNIKE", ["KARYAWAN", "ATASAN_1"]);
  const hr = await account(
    "HRD",
    "EUNIKE",
    ["KARYAWAN", "HRD"],
    manager.employee_id,
  );
  const employee = await account(
    "EMP",
    "EUNIKE",
    ["KARYAWAN"],
    manager.employee_id,
  );
  const sk = await account("SK1", "SK", ["KARYAWAN"], manager.employee_id);
  await pool.query("INSERT INTO hr_calendar_year VALUES(2030,true,1)");
  await savePolicy(admin, {
    department: "EUNIKE",
    year: 2030,
    free: 8,
    mandatory: 7,
    expiry: "2031-03-31",
  });
  await savePolicy(admin, {
    department: "SK",
    year: 2030,
    free: 8,
    mandatory: 7,
    expiry: "2031-03-31",
  });
  const input = {
    type: "ANNUAL",
    start: "2030-11-01",
    end: "2030-11-05",
    segment: "FULL" as const,
    reason: "Pengujian cuti",
  };
  await t.test("hari efektif berbeda per departemen", async () => {
    const a = await preview(pool, employee, input),
      b = await preview(pool, sk, input);
    assert.deepEqual(
      a.days.filter((d) => d.amount).map((d) => d.date),
      ["2030-11-01", "2030-11-04", "2030-11-05"],
    );
    assert.deepEqual(
      b.days.filter((d) => d.amount).map((d) => d.date),
      ["2030-11-01", "2030-11-02", "2030-11-05"],
    );
  });
  await t.test("superadmin bukan HRD dan bukan karyawan", async () => {
    await assert.rejects(() => preview(pool, admin, input));
    await assert.rejects(() => report(admin, 2030));
    await assert.rejects(() => reportRoster(admin, 2030));
    await assert.rejects(() => reportRoster(employee, 2030));
    await assert.rejects(() => reportRoster(hr, 2019));
  });
  await t.test("layanan pribadi dan antrean memeriksa peran, pegawai serta sandi awal", async () => {
    const ineligible: Actor[] = [
      { ...employee, roles: [] },
      { ...employee, employee_id: null },
      { ...manager, must_change_password: true },
    ];
    for (const actor of ineligible) {
      await assert.rejects(() => personalBalance(actor));
      await assert.rejects(() => personalStats(actor, 2030));
      await assert.rejects(() => personalRequests(actor));
      await assert.rejects(() => reviewQueue(actor));
      await assert.rejects(() => reviewCount(actor));
    }
    const secondManager = await account("ATASANDUA", "SK", ["ATASAN_2"]);
    for (const actor of [employee, secondManager, admin]) {
      assert.equal((await personalRequests(actor)).total, 0);
      assert.deepEqual(await personalStats(actor, 2030), { CUTI: 0, SAKIT: 0, IZIN: 0 });
      await assert.rejects(() => reviewQueue(actor));
      await assert.rejects(() => reviewCount(actor));
    }
    assert.equal(await reviewCount(manager), 0);
    assert.equal(await reviewCount(hr), 0);
  });
  const p = await preview(pool, employee, input);
  const key = randomUUID();
  const id = await submit(employee, input, key, p.fingerprint);
  await t.test("submit idempoten dan saldo dicadangkan", async () => {
    assert.equal(await submit(employee, input, key, p.fingerprint), id);
    assert.deepEqual(await report(hr, 2030), []);
    assert.ok((await reportRoster(hr, 2030)).some(person => person.employee_id === employee.employee_id));
    const b = (await getBalances(pool, employee.employee_id)).find(
      (b) => b.bucket === "FREE",
    )!;
    assert.equal(b.available, 5);
    assert.equal(b.reserved, 3);
    const balance = await personalBalance(employee);
    assert.deepEqual(
      [balance.grant, balance.available, balance.reserved, balance.used, balance.mandatory],
      [8, 5, 3, 0, 0],
    );
    assert.equal(await reviewCount(manager), 1);
    assert.equal(await reviewCount(hr), 1);
    assert.deepEqual((await personalRequests(sk)).items, []);
  });
  await t.test("self approval dan atasan tanpa akses ditolak", async () => {
    await assert.rejects(() => decide(employee, id, 1, "APPROVE", ""));
    await assert.rejects(() => decide(admin, id, 1, "APPROVE", ""));
  });
  await t.test("approve membuat tepat satu baris per hari", async () => {
    await decide(manager, id, 1, "APPROVE", "Disetujui");
    assert.equal(
      (await pool.query("SELECT * FROM hr_request_day WHERE request_id=$1", [id]))
        .rowCount,
      3,
    );
    await assert.rejects(() => decide(manager, id, 1, "APPROVE", ""));
    const b = (await getBalances(pool, employee.employee_id)).find(
      (b) => b.bucket === "FREE",
    )!;
    assert.equal(b.used, 3);
    assert.equal(b.reserved, 0);
    assert.equal(b.available, 5);
  });
  await t.test("laporan dan pembatalan mengembalikan saldo", async () => {
    const approved = await report(hr, 2030);
    assert.equal(approved.length, 3);
    assert.deepEqual(approved.map(d => d.date), ["2030-11-05", "2030-11-04", "2030-11-01"]);
    for (const d of approved) {
      assert.equal(d.employee_id, employee.employee_id);
      assert.equal(d.department_id, "EUNIKE");
      assert.equal(d.category, "CUTI");
      assert.equal(d.fraction, 1);
    }
    assert.deepEqual(await report(hr, 2029), []);
    await decide(employee, id, 2, "CANCEL", "Batal perjalanan");
    assert.deepEqual(await report(hr, 2030), approved);
    assert.deepEqual(await personalStats(employee, 2030), { CUTI: 3, SAKIT: 0, IZIN: 0 });
    assert.deepEqual(await personalStats(hr, 2030), { CUTI: 0, SAKIT: 0, IZIN: 0 });
    assert.equal((await reviewQueue(manager)).items[0].status, "CANCEL_REQUESTED");
    await decide(manager, id, 3, "APPROVE_CANCEL", "Diterima");
    assert.equal((await report(hr, 2030)).length, 0);
    assert.deepEqual(await personalStats(employee, 2030), { CUTI: 0, SAKIT: 0, IZIN: 0 });
    assert.equal(await reviewCount(manager), 0);
    assert.equal(
      (await getBalances(pool, employee.employee_id)).find(
        (b) => b.bucket === "FREE",
      )!.available,
      8,
    );
  });
  await t.test(
    "dua pengajuan serentak tidak membuat saldo negatif",
    async () => {
      const a = { ...input, start: "2030-11-04", end: "2030-11-08" },
        b = { ...input, start: "2030-11-11", end: "2030-11-15" };
      const pa = await preview(pool, employee, a),
        pb = await preview(pool, employee, b);
      const results = await Promise.allSettled([
        submit(employee, a, randomUUID(), pa.fingerprint),
        submit(employee, b, randomUUID(), pb.fingerprint),
      ]);
      assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
      const balance = (await getBalances(pool, employee.employee_id)).find(
        (b) => b.bucket === "FREE",
      )!;
      assert.equal(balance.available, 3);
      assert.equal(balance.reserved, 5);
      const r = results.find(
        (r) => r.status === "fulfilled",
      ) as PromiseFulfilledResult<string>;
      await decide(hr, r.value, 1, "REJECT", "Ditolak untuk uji pelepasan");
      assert.equal(
        (await getBalances(pool, employee.employee_id)).find(
          (b) => b.bucket === "FREE",
        )!.available,
        8,
      );
    },
  );
  await t.test("perubahan kalender menahan approval lama", async () => {
    const a = { ...input, start: "2030-11-18", end: "2030-11-18" };
    const p = await preview(pool, employee, a);
    const id = await submit(employee, a, randomUUID(), p.fingerprint);
    await pool.query("UPDATE hr_calendar_year SET version=2 WHERE year=2030");
    await assert.rejects(() => decide(manager, id, 1, "APPROVE", ""));
    await assert.rejects(() => decide(sk, id, 1, "WITHDRAW", ""));
    await assert.rejects(() => decide(sk, id, 999, "WITHDRAW", ""), /Permohonan tidak ditemukan/);
    await decide(employee, id, 1, "WITHDRAW", "");
    await assert.rejects(() => decide(employee, id, 1, "WITHDRAW", ""));
    assert.equal((await requestDetail(employee, id)).request.status, "WITHDRAWN");
    assert.equal((await personalBalance(employee)).reserved, 0);
    assert.equal(await reviewCount(manager), 0);
  });
  await t.test("pratinjau kebijakan tidak menyimpan perubahan", async () => {
    const before = (await getBalances(pool, employee.employee_id)).find(
      (b) => b.bucket === "FREE",
    )!.available;
    const v = (
      await pool.query(
        "SELECT version FROM hr_policy WHERE department_id='EUNIKE' AND year=2030",
      )
    ).rows[0].version;
    assert.equal(
      await savePolicy(
        admin,
        {
          department: "EUNIKE",
          year: 2030,
          free: 9,
          mandatory: 7,
          expiry: "2031-03-31",
        },
        true,
      ),
      3,
    );
    assert.equal(
      (await getBalances(pool, employee.employee_id)).find(
        (b) => b.bucket === "FREE",
      )!.available,
      before,
    );
    assert.equal(
      (
        await pool.query(
          "SELECT version FROM hr_policy WHERE department_id='EUNIKE' AND year=2030",
        )
      ).rows[0].version,
      v,
    );
  });
  await t.test(
    "hitungan kalender tidak menambah hari libur dalam rekap ketidakhadiran",
    async () => {
      await pool.query(
        "UPDATE hr_leave_type SET active=true,counting='CALENDAR',max_days=10 WHERE id='SPECIAL'",
      );
      const a = {
        ...input,
        type: "SPECIAL",
        start: "2030-11-22",
        end: "2030-11-25",
      };
      const p = await preview(pool, employee, a);
      assert.equal(p.total, 4);
      const id = await submit(employee, a, randomUUID(), p.fingerprint);
      await decide(manager, id, 1, "APPROVE", "");
      assert.equal(
        (
          await pool.query("SELECT * FROM hr_request_day WHERE request_id=$1", [
            id,
          ])
        ).rowCount,
        2,
      );
      const [history] = (await personalRequests(employee)).items.filter(row => row.id === id);
      assert.equal(Number(history.total), 4);
      assert.equal((await personalStats(employee, 2030)).CUTI, 2);
      await decide(employee, id, 2, "CANCEL", "Uji selesai");
      await decide(manager, id, 3, "APPROVE_CANCEL", "Selesai");
    },
  );
  await t.test(
    "pratinjau cuti wajib tidak menyimpan batch atau saldo",
    async () => {
      const x = {
        department: "EUNIKE",
        year: 2030,
        dates: ["2030-12-24", "2030-12-26"],
        key: randomUUID(),
      };
      assert.equal(await publishMandatory(admin, x, true), 3);
      assert.equal(
        (
          await pool.query("SELECT * FROM hr_mandatory_batch WHERE id=$1", [
            x.key,
          ])
        ).rowCount,
        0,
      );
      assert.equal(
        (await getBalances(pool, employee.employee_id)).find(
          (b) => b.bucket === "MANDATORY",
        )!.used,
        0,
      );
    },
  );
  await t.test("cuti wajib idempoten dan tidak memotong bebas", async () => {
    const x = {
      department: "EUNIKE",
      year: 2030,
      dates: ["2030-12-24", "2030-12-26"],
      key: randomUUID(),
    };
    assert.equal(await publishMandatory(admin, x), 3);
    assert.equal(await publishMandatory(admin, x), 0);
    const bs = await getBalances(pool, employee.employee_id);
    assert.equal(bs.find((b) => b.bucket === "FREE")!.available, 8);
    assert.equal(bs.find((b) => b.bucket === "MANDATORY")!.used, 2);
    const summary = await personalBalance(employee);
    assert.equal(summary.mandatory, 2);
    assert.equal(summary.available, 8);
    assert.equal((await personalStats(employee, 2030)).CUTI, 2);
  });
  await t.test("expiry idempoten dan tidak menghapus histori", async () => {
    await pool.query(
      "UPDATE hr_entitlement SET usable_until='2020-03-31' WHERE employee_id=$1 AND bucket='FREE'",
      [employee.employee_id],
    );
    assert.equal(await expireBalances(), 1);
    assert.equal(await expireBalances(), 0);
    const b = (await getBalances(pool, employee.employee_id)).find(
      (b) => b.bucket === "FREE",
    )!;
    assert.equal(b.available, 0);
    assert.equal(b.expired, 8);
    assert.equal((await personalBalance(employee)).available, 0);
  });
  await t.test("profil anggota yang sudah ada dipakai kembali dan tugas non-HR dipertahankan", async () => {
    const profileId = randomUUID();
    await pool.query('INSERT INTO "user"(id,email) VALUES($1,$2)', [profileId,"anggota@example.test"]);
    await pool.query("INSERT INTO profile(id,user_id,profile_email) VALUES($1,$1,$2)", [profileId,"anggota@example.test"]);
    await pool.query("INSERT INTO profile_role(profile_id,role_code) VALUES($1,'anggota')", [profileId]);
    const input: Parameters<typeof saveAccount>[1] = { name:"Anggota uji",email:"anggota@example.test",code:"DUAL",department:"SK",
      starts:"2020-01-01",manager:"",password:"Only-an-automated-test-password",roles:["KARYAWAN"],active:true };
    assert.equal(await saveAccount(admin,input), profileId);
    assert.equal(await saveAccount(admin,{...input,id:profileId,roles:["ATASAN_2"],password:""}), profileId);
    const {rows} = await pool.query("SELECT role_code FROM profile_role WHERE profile_id=$1 ORDER BY role_code", [profileId]);
    assert.deepEqual(rows.map(r=>r.role_code), ["anggota","atasan_2"]);
    assert.equal((await pool.query("SELECT roles FROM auth_account WHERE profile_id=$1", [profileId])).rows[0].roles.length,0);
  });
  await t.test("editor pegawai mempertahankan superadmin dan hanya mengubah peran HR pada akun yang sama", async () => {
    const update: Parameters<typeof saveAccount>[1] = {
      id: admin.id, name: "Admin", email: "admin@example.test", code: "ADMIN", department: "SK",
      starts: "2020-01-01", manager: "", password: "", roles: ["ATASAN_1"], active: true,
    };
    await saveAccount(admin, update, true);
    const roles = async () => (await pool.query("SELECT roles FROM hr_account_directory WHERE id=$1", [admin.id])).rows[0].roles;
    assert.deepEqual(await roles(), ["ATASAN_1", "SUPERADMIN"]);
    await saveAccount(admin, { ...update, roles: [] }, true);
    assert.deepEqual(await roles(), ["SUPERADMIN"]);
    await assert.rejects(() => saveAccount(admin, { ...update, active: false }, true));
    await assert.rejects(() => saveAccount(admin, { ...update, id: undefined }, true));
  });
  await t.test("pengajuan tanpa atasan masuk antrean HRD dan bukti hanya terhubung ke permohonan pemilik", async () => {
    const employee = await account("BEBAS","RSK",["KARYAWAN"]);
    const input = {type:"SPECIAL",start:"2030-12-13",end:"2030-12-13",segment:"FULL" as const,reason:"Acara keluarga"};
    const p = await preview(pool,employee,input);
    assert.equal(p.approver,null);
    const proof = {name:"bukti.pdf",mime:"application/pdf",buffer:Buffer.from("%PDF-1.4\nBukti uji")};
    const key = randomUUID();
    const id = await submit(employee,input,key,p.fingerprint,proof);
    assert.equal(await submit(employee,input,key,p.fingerprint,proof),id);
    const {rows:[attachment]} = await pool.query("SELECT file_key,size_bytes FROM hr_attachment WHERE request_id=$1", [id]);
    assert.deepEqual(await readProof(attachment.file_key),proof.buffer);
    assert.equal(attachment.size_bytes,proof.buffer.length);
    await assert.rejects(() => requestDetail(manager,id));
    await assert.rejects(() => decide(manager,id,1,"APPROVE","Ditinjau"));
    assert.equal((await requestDetail(hr,id)).file.file_name,"bukti.pdf");
    assert.equal((await pool.query("SELECT count(*)::int n FROM notification WHERE modul='hr' AND link=$1", ["/hr/requests/"+id])).rows[0].n,1);
    await decide(hr,id,1,"APPROVE","Ditinjau HRD");
    assert.equal((await requestDetail(employee,id)).request.status,"APPROVED");
  });
  await t.test("roster mengikuti masa kerja dan riwayat penempatan meski login sudah nonaktif", async () => {
    const former = await account("MUTASI", "EUNIKE", ["KARYAWAN"], "", "2025-07-01");
    const update: Parameters<typeof saveAccount>[1] = {
      id: former.id, name: "MUTASI", email: "mutasi@example.test", code: "MUTASI",
      department: "SK", manager: "", starts: "2025-07-01", password: "",
      roles: ["KARYAWAN"], active: false,
    };
    const storedEnd = async () => (await pool.query(
      "SELECT ends_on FROM hr_employee WHERE id=$1", [former.employee_id],
    )).rows[0].ends_on;
    await assert.rejects(() => saveAccount(admin, { ...update, ends: "2025-06-30" }));
    await saveAccount(admin, { ...update, ends: "2026-08-31" });
    await saveAccount(admin, update);
    assert.equal(await storedEnd(), "2026-08-31");
    await saveAccount(admin, { ...update, ends: "" });
    assert.equal(await storedEnd(), null);
    await saveAccount(admin, { ...update, ends: "2026-08-31" });
    await pool.query(
      `INSERT INTO hr_assignment(employee_id, department_id, effective_on) VALUES
         ($1,'SK','2026-03-01'), ($1,'RSK','2026-09-01')`,
      [former.employee_id],
    );
    await pool.query("DELETE FROM profile_role WHERE profile_id=$1", [former.id]);
    const later = await account("MASUK27", "SK", ["KARYAWAN"], "", "2027-01-01");
    const technical = await account("ADMINTEKNIS", "", ["SUPERADMIN"]);

    const inYear = await reportRoster(hr, 2026);
    const matches = inYear.filter(person => person.employee_id === former.employee_id);
    assert.equal(matches.length, 1);
    assert.equal(matches[0].department_id, "SK");
    assert.deepEqual(new Set(matches[0].departments), new Set(["EUNIKE", "SK"]));
    assert.ok(!inYear.some(person => person.employee_id === later.employee_id));
    assert.ok(!inYear.some(person => person.employee_id === technical.employee_id));
    const nextYear = await reportRoster(hr, 2027);
    assert.ok(!nextYear.some(person => person.employee_id === former.employee_id));
    assert.ok(nextYear.some(person => person.employee_id === later.employee_id));
  });
  await t.test("detail lama mengikuti rentang masa kerja termasuk hari pertama dan terakhir", async () => {
    const dates = async () => (await report(hr, 2030))
      .filter(row => row.employee_id === employee.employee_id)
      .map(row => row.date);
    assert.deepEqual(await dates(), ["2030-12-26", "2030-12-24"]);
    await pool.query("UPDATE hr_employee SET ends_on='2030-12-24' WHERE id=$1", [employee.employee_id]);
    assert.deepEqual(await dates(), ["2030-12-24"]);
    assert.equal((await personalStats(employee, 2030)).CUTI, 1);
    await pool.query(
      "UPDATE hr_employee SET starts_on='2030-12-26', ends_on=NULL WHERE id=$1",
      [employee.employee_id],
    );
    assert.deepEqual(await dates(), ["2030-12-26"]);
    assert.equal((await personalStats(employee, 2030)).CUTI, 1);
  });
  await t.test("saldo efektif menjumlah hak bebas yang masih berlaku dan menelusuri koreksi hak tahun ini", async () => {
    const subject = await account("HAKBARU", "RSK", ["KARYAWAN"]);
    const empty = await personalBalance(subject);
    assert.equal(empty.available, 0);
    assert.equal(empty.grant, null);
    for (const [year, free, expiry] of [
      [2028, 10, "2030-10-14"],
      [2029, 2, "2030-10-15"],
      [2030, 4, "2031-01-31"],
      [2030, 6, "2031-01-31"],
      [2031, 12, "2032-01-31"],
    ] as const) {
      await savePolicy(admin, { department: "RSK", year, free, mandatory: 8, expiry });
    }
    const summary = await personalBalance(subject, "2030-10-15");
    assert.equal(summary.available, 8);
    assert.equal(summary.grant, 6);
    assert.equal(summary.carryover, 2);
    assert.equal(summary.mandatory, 0);
    const nextDay = await personalBalance(subject, "2030-10-16");
    assert.equal(nextDay.available, 6);
    assert.equal(nextDay.carryover, 0);
  });
  await t.test("hari statistik pribadi dibagi per tanggal efektif dan kategori lintas tahun", async () => {
    const subject = await account("TAHUNBARU", "RSK", ["KARYAWAN"]);
    for (const [type, status, fraction] of [
      ["SICK_LIGHT", "APPROVED", 1],
      ["PERMIT_PRIVATE", "CANCEL_REQUESTED", 0.5],
      ["ANNUAL", "CANCELLED", 1],
    ] as const) {
      // Simulasikan data lama: hari efektif harus tunduk pada status induk saat ini.
      await pool.query(
        `WITH inserted AS (
           INSERT INTO hr_request(employee_id,type_id,start_date,end_date,fraction,segment,reason,status,snapshot,idempotency_key)
           VALUES ($1,$2,'2030-12-31','2031-01-01',$4,CASE WHEN $4::numeric=1 THEN 'FULL' ELSE 'AM' END,
                   'Uji pergantian tahun',$3,'{}',gen_random_uuid())
           RETURNING id, employee_id, fraction
         )
         INSERT INTO hr_request_day(request_id,employee_id,date,fraction,department_id)
         SELECT id, employee_id, day, fraction, 'RSK' FROM inserted
         CROSS JOIN (VALUES ('2030-12-31'::date),('2031-01-01'::date)) AS dates(day)`,
        [subject.employee_id, type, status, fraction],
      );
    }
    for (const year of [2030, 2031]) {
      assert.deepEqual(await personalStats(subject, year), { CUTI: 0, SAKIT: 1, IZIN: 0.5 });
    }
    assert.deepEqual(await personalStats(subject, 2029), { CUTI: 0, SAKIT: 0, IZIN: 0 });
  });
  await t.test("badge dan halaman antrean melampaui 500 tanpa mengikutkan objek di luar wewenang", async () => {
    const teamLead = await account("PENILAI", "RSK", ["ATASAN_1"]);
    const member = await account("BAWAHAN", "RSK", ["KARYAWAN"], teamLead.employee_id);
    const originalHrCount = await reviewCount(hr);
    // 500 pengajuan baru, satu pembatalan, dan satu keputusan lama.
    await pool.query(
      `INSERT INTO hr_request(employee_id,type_id,start_date,end_date,fraction,segment,reason,status,
                              assigned_approver,snapshot,idempotency_key,created_at)
       SELECT $1,'ANNUAL',DATE '2031-01-01'+i,DATE '2031-01-01'+i,1,'FULL','Uji paginasi',
              CASE i WHEN 501 THEN 'CANCEL_REQUESTED' WHEN 502 THEN 'REJECTED' ELSE 'PENDING' END,
              $2,'{"total":1}',gen_random_uuid(),'2030-01-01'::timestamptz + i * INTERVAL '1 minute'
       FROM generate_series(1,502) AS seq(i)`,
      [member.employee_id, teamLead.employee_id],
    );
    // HRD tidak menilai pengajuannya sendiri. Atasan yang ditugaskan tetap bisa.
    const { rows: [hrOwn] } = await pool.query(
      `INSERT INTO hr_request(employee_id,type_id,start_date,end_date,fraction,segment,reason,status,
                              assigned_approver,snapshot,idempotency_key)
       VALUES($1,'ANNUAL','2031-01-01','2031-01-01',1,'FULL','Uji pemilik','PENDING',$2,'{"total":1}',gen_random_uuid())
       RETURNING id`,
      [hr.employee_id, teamLead.employee_id],
    );
    const { rows: [unassigned] } = await pool.query(
      `INSERT INTO hr_request(employee_id,type_id,start_date,end_date,fraction,segment,reason,status,snapshot,idempotency_key)
       VALUES($1,'ANNUAL','2031-01-02','2031-01-02',1,'FULL','Rute HRD','PENDING','{"total":1}',gen_random_uuid())
       RETURNING id`,
      [teamLead.employee_id],
    );
    const team = await reviewQueue(teamLead);
    assert.equal(team.total, 502);
    assert.equal(await reviewCount(teamLead), team.total);
    const seen = new Set<string>();
    for (let page = 1; page <= team.pageCount; page++) {
      const rows = page === 1 ? team.items : (await reviewQueue(teamLead, page)).items;
      for (const row of rows) {
        assert.ok(["PENDING", "CANCEL_REQUESTED"].includes(row.status));
        seen.add(row.id);
      }
    }
    assert.equal(seen.size, team.total);
    assert.ok(seen.has(hrOwn.id));
    assert.ok(!seen.has(unassigned.id));
    assert.equal(await reviewCount(manager), 0);
    assert.equal(await reviewCount(hr), originalHrCount + 502);
    assert.equal((await reviewQueue(hr)).total, originalHrCount + 502);
    await assert.rejects(() => requestDetail(manager, hrOwn.id));
    await assert.rejects(() => decide(manager, hrOwn.id, 1, "WITHDRAW", ""));

    const oldestFixture = (await pool.query(
      "SELECT id FROM hr_request WHERE employee_id=$1 ORDER BY created_at ASC LIMIT 1", [member.employee_id],
    )).rows[0];
    const pendingByStart = await hrdRequests(hr, { pending_sort: "start" }, true);
    assert.equal(pendingByStart.length, 500);
    assert.ok(pendingByStart.some(r => r.id === oldestFixture.id));
    assert.ok(pendingByStart.every(r => ["PENDING", "CANCEL_REQUESTED"].includes(r.status)));
    const byStatus = await hrdRequests(hr, {requests_sort: "status"}, false);
    assert.equal(byStatus.length, 500);
    await assert.rejects(() => hrdRequests(employee, {}, false), /Akses HRD/);

    const history = await personalRequests(member);
    assert.equal(history.total, 502);
    const last = await personalRequests(member, history.pageCount);
    assert.equal(last.items.length, 2);
    assert.equal(last.page, history.pageCount);
    assert.ok(!last.items.some(row => row.id === hrOwn.id));
    const mine = await personalRequests(teamLead);
    assert.deepEqual(mine.items.map(row => row.id), [unassigned.id]);
  });

  await t.test("durasi jam bebas potongan dan satu izin aktif per tanggal lintas jenis", async () => {
    const subject = await account("DURASI", "EUNIKE", ["KARYAWAN"], manager.employee_id);
    await pool.query(`INSERT INTO hr_leave_type(id,name,category,active,deduction,half_day,two_hours,four_hours,full_day)
      VALUES ('UJI_JAM','Izin per jam','IZIN',true,'FREE',true,true,true,false),
             ('UJI_IZIN','Izin lainnya','IZIN',true,'NONE',true,false,false,true)`);
    const request: LeaveInput = {type:"UJI_JAM",start:"2030-12-09",end:"2030-12-09",segment:"H2",reason:"Mengurus dokumen"};
    const review = (data: LeaveInput) => preview(pool, subject, data);
    const apply = async (data: LeaveInput) => submit(subject, data, randomUUID(), (await review(data)).fingerprint);
    const other: LeaveInput = { ...request, type:"UJI_IZIN", segment:"PM" };
    const multi: LeaveInput = { ...other, start:"2030-12-06", end:"2030-12-10", segment:"FULL" };
    await assert.rejects(() => review({...request, segment:"FULL"}), /Durasi ini tidak diizinkan/);
    await assert.rejects(() => review({...other, segment:"H2"}), /Durasi ini tidak diizinkan/);
    for (const segment of ["AM","PM","H2","H4"] as const) {
      await assert.rejects(() => review({...request, end:"2030-12-10", segment}), /satu tanggal/);
    }
    const fullPreview = await review(multi);
    assert.equal(fullPreview.total, 3);
    const two = await review(request);
    const four = await review({...request, segment:"H4"});
    assert.deepEqual(two.allocations, []);
    assert.deepEqual(four.allocations, []);
    assert.equal(two.total, 0.25);
    assert.equal(four.total, 0.5);
    assert.equal(two.days[0].reportAmount, 1);
    assert.equal(four.days[0].reportAmount, 1);

    const race = await Promise.allSettled([
      submit(subject, request, randomUUID(), two.fingerprint),
      submit(subject, {...request, segment:"H4"}, randomUUID(), four.fingerprint),
    ]);
    const winner = race.find(r => r.status === "fulfilled");
    assert.ok(winner && winner.status === "fulfilled");
    assert.equal(race.filter(r => r.status === "rejected").length, 1);
    const blocked = /sudah memiliki pengajuan izin/;
    await assert.rejects(() => review(other), blocked);
    await assert.rejects(() => review(multi), blocked);
    await decide(manager, winner.value, 1, "APPROVE", "");
    assert.equal((await personalStats(subject, 2030)).IZIN, 1);
    assert.equal((await pool.query("SELECT 1 FROM hr_leave_ledger WHERE request_id=$1", [winner.value])).rowCount, 0);
    await assert.rejects(() => review(other), blocked);
    await decide(subject, winner.value, 2, "CANCEL", "Penjadwalan ulang");
    await assert.rejects(() => review(other), blocked);
    await decide(manager, winner.value, 3, "APPROVE_CANCEL", "Dapat dijadwalkan ulang");
    assert.equal((await personalStats(subject, 2030)).IZIN, 0);

    const withdrawn = await apply(other);
    await assert.rejects(() => review({...other, segment:"AM"}), blocked);
    await decide(subject, withdrawn, 1, "WITHDRAW", "");
    const rejected = await apply(other);
    await decide(manager, rejected, 1, "REJECT", "Koreksi tanggal");
    const accepted = await apply(other);
    // Permohonan lama yang menunggu saat migrasi memiliki snapshot tanpa reportAmount.
    await pool.query(`UPDATE hr_request SET snapshot=snapshot #- '{days,0,reportAmount}' WHERE id=$1`, [accepted]);
    await decide(manager, accepted, 1, "APPROVE", "");
    assert.equal((await personalStats(subject, 2030)).IZIN, 1);
    assert.equal((await requestDetail(subject, accepted)).request.snapshot.total, 0.5);

    // Berikan hak hanya setelah memastikan dua dan empat jam bisa dipakai tanpa saldo.
    const {rows:[grant]} = await pool.query(`INSERT INTO hr_entitlement(employee_id,year,bucket,usable_until)
      VALUES ($1,2030,'FREE','2031-03-31') RETURNING id`, [subject.employee_id]);
    await pool.query(`INSERT INTO hr_leave_ledger(entitlement_id,event,available_delta,reason)
      VALUES ($1,'GRANT',1,'Alokasi uji')`, [grant.id]);
    const next: LeaveInput = {...request, start:"2030-12-10", end:"2030-12-10", segment:"AM"};
    const older = await apply({ ...other, start: next.start, end: next.end });
    await pool.query("UPDATE hr_request SET snapshot = snapshot - 'days' WHERE id = $1", [older]);
    await assert.rejects(() => review(next), blocked);
    await decide(subject, older, 1, "WITHDRAW", "");
    const paidHalf = await apply(next);
    await decide(manager, paidHalf, 1, "APPROVE", "");
    assert.equal((await getBalances(pool,subject.employee_id))[0].used, 0.5);
    assert.equal((await personalStats(subject, 2030)).IZIN, 1.5);
  });

  await t.test("urut audit diterapkan sebelum batas 100", async () => {
    await pool.query(`INSERT INTO audit_log(modul,action,entity_id,created_at)
      SELECT 'hr','TYPE_CHANGED','fixture-' || i, '2000-01-01'::timestamptz + i * interval '1 hour'
      FROM generate_series(0,101) AS seq(i)`);
    const result = await adminData({ sort: "time", dir: "asc" });
    assert.equal(result.audits.length, 100);
    assert.equal(result.audits[0].entity_id, "fixture-0");
  });
});
