ALTER TABLE "hr_leave_type"
  ADD COLUMN "two_hours" boolean NOT NULL DEFAULT false,
  ADD COLUMN "four_hours" boolean NOT NULL DEFAULT false,
  ADD COLUMN "full_day" boolean NOT NULL DEFAULT true,
  ADD CONSTRAINT "hr_leave_type_duration_ck" CHECK (NOT "hr_leave_type"."active" OR "hr_leave_type"."half_day" OR "hr_leave_type"."two_hours" OR "hr_leave_type"."four_hours" OR "hr_leave_type"."full_day");
--> statement-breakpoint
ALTER TABLE "hr_request"
  DROP CONSTRAINT "hr_request_fraction_ck",
  DROP CONSTRAINT "hr_request_segment_ck",
  ADD CONSTRAINT "hr_request_fraction_ck" CHECK ("hr_request"."fraction" IN (0.25, 0.5, 1)),
  ADD CONSTRAINT "hr_request_segment_ck" CHECK ("hr_request"."segment" IN ('FULL','AM','PM','H2','H4')),
  ADD CONSTRAINT "hr_request_hours_ck" CHECK (CASE "hr_request"."segment" WHEN 'H2' THEN "hr_request"."start_date" = "hr_request"."end_date" AND "hr_request"."fraction" = 0.25 WHEN 'H4' THEN "hr_request"."start_date" = "hr_request"."end_date" AND "hr_request"."fraction" = 0.5 ELSE "hr_request"."fraction" IN (0.5, 1) END);
--> statement-breakpoint
-- Allocations survive approval and cancellation. They record the actual deduction at
-- submission even if the administrator subsequently changed the type's default.
UPDATE "hr_request_day" d
SET "fraction" = 1
FROM "hr_request" r
WHERE d."request_id" = r."id"
  AND r."source" = 'PERSONAL' AND r."segment" IN ('AM', 'PM')
  AND d."fraction" <> 1
  AND NOT EXISTS (
    SELECT 1 FROM "hr_allocation" a WHERE a."request_id" = r."id"
  );
