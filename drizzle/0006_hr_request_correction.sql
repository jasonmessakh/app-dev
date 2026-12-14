CREATE TABLE "hr_correction_charge" (
	"request_id" uuid PRIMARY KEY NOT NULL,
	"amount" numeric(7, 2) NOT NULL,
	CONSTRAINT "hr_correction_charge_ck" CHECK ("hr_correction_charge"."amount" >= 0 AND "hr_correction_charge"."amount" <= 1)
);
--> statement-breakpoint
CREATE TABLE "hr_request_correction" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"request_version" integer NOT NULL,
	"actor_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"previous_type_id" text NOT NULL,
	"previous_type_name" text NOT NULL,
	"previous_segment" text NOT NULL,
	"previous_deduction" numeric(7, 2) NOT NULL,
	"next_type_id" text NOT NULL,
	"next_type_name" text NOT NULL,
	"next_segment" text NOT NULL,
	"next_deduction" numeric(7, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_correction_version_uq" UNIQUE("request_id","request_version"),
	CONSTRAINT "hr_correction_reason_ck" CHECK (btrim("hr_request_correction"."reason") <> ''),
	CONSTRAINT "hr_correction_previous_ck" CHECK (("hr_request_correction"."previous_segment" IN ('H2','H4') AND "hr_request_correction"."previous_deduction" = 0) OR ("hr_request_correction"."previous_segment" IN ('AM','PM') AND "hr_request_correction"."previous_deduction" = 0.5) OR ("hr_request_correction"."previous_segment" = 'FULL' AND "hr_request_correction"."previous_deduction" = 1)),
	CONSTRAINT "hr_correction_next_ck" CHECK (("hr_request_correction"."next_segment" IN ('AM','PM') AND "hr_request_correction"."next_deduction" = 0.5) OR ("hr_request_correction"."next_segment" = 'FULL' AND "hr_request_correction"."next_deduction" = 1))
);
--> statement-breakpoint
ALTER TABLE "hr_leave_ledger" DROP CONSTRAINT "hr_ledger_uq";--> statement-breakpoint
ALTER TABLE "hr_correction_charge" ADD CONSTRAINT "hr_correction_charge_request_id_hr_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_request"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request_correction" ADD CONSTRAINT "hr_request_correction_request_id_hr_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_request"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request_correction" ADD CONSTRAINT "hr_request_correction_actor_id_profile_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request_correction" ADD CONSTRAINT "hr_request_correction_previous_type_id_hr_leave_type_id_fk" FOREIGN KEY ("previous_type_id") REFERENCES "public"."hr_leave_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request_correction" ADD CONSTRAINT "hr_request_correction_next_type_id_hr_leave_type_id_fk" FOREIGN KEY ("next_type_id") REFERENCES "public"."hr_leave_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "hr_ledger_uq" ON "hr_leave_ledger" USING btree ("request_id","entitlement_id","event") WHERE "hr_leave_ledger"."event" NOT IN ('CORRECTION_CHARGE','CORRECTION_REFUND','CORRECTION_SETTLE');