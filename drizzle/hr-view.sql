-- View saldo cuti (jumlah buku besar per kuota). Aman diulang.
CREATE OR REPLACE VIEW hr_balance AS
SELECT e.id, e.employee_id, e.year, e.bucket, e.usable_until,
  COALESCE(sum(l.available_delta),0)::float8 AS available,
  COALESCE(sum(l.reserved_delta),0)::float8  AS reserved,
  COALESCE(sum(l.used_delta),0)::float8      AS used,
  COALESCE(sum(l.expired_delta),0)::float8   AS expired
FROM hr_entitlement e
LEFT JOIN hr_leave_ledger l ON l.entitlement_id = e.id
GROUP BY e.id;
