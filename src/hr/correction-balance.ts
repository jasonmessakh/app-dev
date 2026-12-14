import { randomUUID } from "node:crypto";
import type { Db } from "./db";
import { ensure, today, type Balance } from "./domain";

type Fund = Balance & {
  granted: number;
  funded: number;
  settled: number;
  settledThisTerm: number;
};
type Position = { funds: Fund[]; charge: number; debt: number };
type ChargeRef = { employeeId: string; requestId: string; date: string };
type ChargeUpdate = ChargeRef & { amount: number; reason: string; actorId: string };
type Posting = { fund: Fund; amount: number; available: number; event: "CORRECTION_CHARGE" | "CORRECTION_SETTLE" | "CORRECTION_REFUND" };

// The same query deals with unissued entitlements and deficits whose original term has expired.
// No condition on usable_until here: a debt survives expiry. A pre-issued future term
// becomes part of the person's available balance when its entitlement year opens.
const debtForYear = `SELECT COALESCE(SUM(q.amount - COALESCE((
    SELECT SUM(a.amount) FROM hr_allocation a JOIN hr_entitlement e ON e.id=a.entitlement_id
    WHERE a.request_id=q.request_id AND e.year <= $2
  ), 0)), 0)
  FROM hr_correction_charge q JOIN hr_request r ON r.id=q.request_id
  WHERE r.employee_id=$1 AND q.amount>0`;

export async function outstandingCorrectionDebt(c: Db, employeeId: string, year: number) {
  const {rows:[row]} = await c.query<{ debt: number }>(`SELECT (${debtForYear})::float8 AS debt`, [employeeId, year]);
  return row.debt;
}

async function position(c: Db, employeeId: string, asOf: string, requestId: string | null): Promise<Position> {
  const {rows:[row]} = await c.query<Position>(`
    SELECT (${debtForYear})::float8 AS debt,
      COALESCE((SELECT amount FROM hr_correction_charge WHERE request_id=$3), 0)::float8 AS charge,
      COALESCE((
        SELECT jsonb_agg(to_jsonb(b) || jsonb_build_object(
          'granted', l.granted, 'funded', COALESCE(a.amount,0),
          'settled', l.settled, 'settledThisTerm', l.settled_term)
          ORDER BY b.year,b.bucket)
        FROM hr_balance b
        LEFT JOIN hr_allocation a ON a.entitlement_id=b.id AND a.request_id=$3
        CROSS JOIN LATERAL (
          SELECT COALESCE(SUM(available_delta) FILTER (WHERE event IN ('GRANT','ADJUST')),0) AS granted,
                 COALESCE(SUM(used_delta) FILTER (WHERE event='CORRECTION_SETTLE' AND request_id=$3),0) AS settled,
                 COALESCE(SUM(used_delta) FILTER (WHERE event='CORRECTION_SETTLE'),0) AS settled_term
          FROM hr_leave_ledger WHERE entitlement_id=b.id
        ) l WHERE b.employee_id=$1
      ), '[]'::jsonb) AS funds`, [employeeId, Number(asOf.slice(0,4)), requestId]);
  return row;
}

function isAvailable(fund: Fund, asOf: string) {
  return fund.bucket === "FREE" && fund.year <= Number(asOf.slice(0,4)) && fund.usable_until >= asOf;
}

// Database amounts have a scale of two. Round monetary-style arithmetic at
// this boundary so that, e.g., 0.33 + 0.67 cannot leave a phantom debt.
function days(value: number) {
  return Math.round(value * 100) / 100 || 0;
}

function netAvailable(state: Position, asOf: string) {
  return days(state.funds.reduce((sum, f) => sum + (isAvailable(f, asOf) ? f.available : 0), 0) - state.debt);
}

export async function correctionBalanceSummary(c: Db, employeeId: string, asOf = today()) {
  const state = await position(c, employeeId, asOf, null);
  return { balances: state.funds, correctionDebt: state.debt, available: netAvailable(state, asOf) };
}

// Positive postings fund the charge. Negative postings return only the funded portion;
// an unpaid portion disappears simply by reducing the target. Return later-expiring funds first.
function planCharge(state: Position, target: number, date: string, asOf: string) {
  const year = Number(date.slice(0,4));
  const funds = [...state.funds].filter(f => f.bucket === "FREE").sort((a,b) =>
    a.year - b.year || a.usable_until.localeCompare(b.usable_until) || a.id.localeCompare(b.id));
  let need = days(target - funds.reduce((sum, f) => sum + f.funded, 0));
  const postings: Posting[] = [];
  if (need > 0) {
    const available = funds.filter(f => f.available > 0 && f.usable_until >= date && f.usable_until >= asOf);
    // Consume currently valid rights by earliest expiry, then use any later term already issued.
    available.sort((a,b) => Number(a.year > year) - Number(b.year > year)
      || (a.year > year && b.year > year ? a.year - b.year : 0)
      || a.usable_until.localeCompare(b.usable_until) || a.year - b.year || a.id.localeCompare(b.id));
    for (const fund of available) {
      const amount = Math.min(need, fund.available);
      postings.push({fund, amount, available: -amount, event: fund.year <= year ? "CORRECTION_CHARGE" : "CORRECTION_SETTLE"});
      need = days(need - amount);
      if (!need) break;
    }
  } else if (need < 0) {
    for (const fund of funds.reverse()) {
      const refund = Math.min(-need, fund.funded);
      if (!refund) continue;
      const fromSettlement = Math.min(refund, fund.settled);
      if (fromSettlement) postings.push({fund, amount: -fromSettlement,
        available: fund.usable_until >= asOf ? fromSettlement : 0, event: "CORRECTION_SETTLE"});
      const fromCharge = days(refund - fromSettlement);
      if (fromCharge) postings.push({fund, amount: -fromCharge,
        available: fund.usable_until >= asOf ? fromCharge : 0, event: "CORRECTION_REFUND"});
      need = days(need + refund);
      if (!need) break;
    }
  }
  let projected = netAvailable(state, asOf) - (target - state.charge);
  for (const post of postings) {
    if (post.fund.year <= Number(asOf.slice(0,4))) projected += post.amount;
    if (isAvailable(post.fund, asOf)) projected += post.available;
  }
  return { postings, available: days(projected) };
}

export async function previewCorrectionBalances(c: Db, ref: ChargeRef) {
  const asOf = today();
  const state = await position(c, ref.employeeId, asOf, ref.requestId);
  return {
    available: netAvailable(state, asOf),
    half: planCharge(state, 0.5, ref.date, asOf).available,
    full: planCharge(state, 1, ref.date, asOf).available,
  };
}

// All callers hold the hr_employee row lock, shared with ordinary reservations,
// refunds, expiry and annual grants. This keeps the ledger and allocations in one transaction.
async function postFunding(c: Db, requestId: string, entitlementId: string, amount: number, available: number,
  event: Posting["event"], reason: string, actorId: string) {
  if (amount > 0) {
    await c.query(`INSERT INTO hr_allocation(id,request_id,entitlement_id,amount) VALUES($1,$2,$3,$4)
      ON CONFLICT (request_id,entitlement_id) DO UPDATE SET amount=hr_allocation.amount+EXCLUDED.amount`,
      [randomUUID(), requestId, entitlementId, amount]);
  } else {
    const removed = await c.query("DELETE FROM hr_allocation WHERE request_id=$1 AND entitlement_id=$2 AND amount=-$3::numeric",
      [requestId, entitlementId, amount]);
    if (!removed.rowCount) {
      const reduced = await c.query("UPDATE hr_allocation SET amount=amount+$3 WHERE request_id=$1 AND entitlement_id=$2 AND amount>-$3::numeric",
        [requestId, entitlementId, amount]);
      ensure(reduced.rowCount, "Alokasi koreksi tidak sesuai. Muat ulang permohonan.");
    }
  }
  await c.query(`INSERT INTO hr_leave_ledger(id,entitlement_id,request_id,event,available_delta,used_delta,expired_delta,reason,actor_id)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [randomUUID(), entitlementId, requestId, event, available, amount, amount < 0 && !available ? -amount : 0, reason, actorId]);
}

export async function setCorrectionCharge(c: Db, x: ChargeUpdate) {
  ensure([0, 0.5, 1].includes(x.amount), "Durasi koreksi tidak valid.");
  const asOf = today();
  const state = await position(c, x.employeeId, asOf, x.requestId);
  const planned = planCharge(state, x.amount, x.date, asOf);
  await c.query(`INSERT INTO hr_correction_charge(request_id,amount) VALUES($1,$2)
    ON CONFLICT(request_id) DO UPDATE SET amount=EXCLUDED.amount`, [x.requestId,x.amount]);
  for (const post of planned.postings)
    await postFunding(c, x.requestId, post.fund.id, post.amount, post.available, post.event, x.reason, x.actorId);
  // A reduction can free quota while another correction for this employee still has debt.
  const returnedFunds = new Set(planned.postings.filter(p => p.available > 0).map(p => p.fund.id));
  for (const fundId of returnedFunds) await settleCorrectionDebt(c, x.employeeId, fundId, x.actorId);
  return planned.available;
}

// A grant may cover several requests or only part of one. Reapplying the policy sees
// only the still-unfunded amount. Mandatory entitlements can never fund a correction.
export async function settleCorrectionDebt(c: Db, employeeId: string, entitlementId: string, actorId: string) {
  const asOf = today();
  const { rows: [fund] } = await c.query<{available: number; usable_until: string; year: number}>(`
    SELECT available,usable_until,year FROM hr_balance
    WHERE id=$1 AND employee_id=$2 AND bucket='FREE'`, [entitlementId, employeeId]);
  if (!fund || fund.available <= 0 || fund.usable_until < asOf) return;

  type Debt = { request_id: string; due: number; advances: { id: string; amount: number }[] };
  const { rows } = await c.query<Debt>(`SELECT q.request_id,
      (q.amount - COALESCE(SUM(a.amount),0))::float8 AS due,
      COALESCE(jsonb_agg(jsonb_build_object('id',e.id,'amount',a.amount) ORDER BY e.year DESC,e.id)
        FILTER (WHERE e.year > $3 AND e.usable_until >= $4), '[]'::jsonb) AS advances
    FROM hr_correction_charge q JOIN hr_request r ON r.id=q.request_id
    LEFT JOIN hr_allocation a ON a.request_id=q.request_id
    LEFT JOIN hr_entitlement e ON e.id=a.entitlement_id
    WHERE r.employee_id=$1 AND q.amount>0 AND r.start_date <= $2
    GROUP BY q.request_id,q.amount,r.id ORDER BY r.start_date,r.id`,
    [employeeId, fund.usable_until, Math.max(fund.year, Number(asOf.slice(0,4))), asOf]);
  let remaining = fund.available;
  const released = new Set<string>();
  for (const row of rows) {
    let amount = Math.min(remaining, row.due);
    // Policies need not be published in chronological order. Move any advance
    // from a later, unopened term to this earlier right before it can expire.
    for (const advance of row.advances) {
      const move = Math.min(days(remaining - amount), advance.amount);
      if (move <= 0) break;
      await postFunding(c, row.request_id, advance.id, -move, move, "CORRECTION_SETTLE",
        "Pemindahan pelunasan koreksi ke hak cuti bebas yang lebih awal", actorId);
      amount = days(amount + move);
      released.add(advance.id);
    }
    if (amount > 0) {
      await postFunding(c, row.request_id, entitlementId, amount, -amount, "CORRECTION_SETTLE",
        "Pelunasan saldo minus koreksi izin dari hak cuti bebas", actorId);
      remaining = days(remaining - amount);
    }
    if (!remaining) break;
  }
  // A returned advance may fund another correction. Each move releases only a strictly later term.
  for (const futureId of released) await settleCorrectionDebt(c, employeeId, futureId, actorId);
}
