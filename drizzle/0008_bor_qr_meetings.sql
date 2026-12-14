-- Prevent changes to the membership predicate between the inventory and constraint installation.
LOCK TABLE "group", profile_group IN SHARE ROW EXCLUSIVE MODE;
--> statement-breakpoint
DO $preflight$
DECLARE bad_profile uuid;
BEGIN
  SELECT pg.profile_id INTO bad_profile FROM profile_group pg
  JOIN "group" g ON g.id=pg.group_id
  WHERE g.group_type_id='1ddb619d-66dc-4cab-bd1a-5b785052af82' AND g.is_active IS TRUE
    AND pg.profile_id IS NOT NULL AND pg.status='Aktif' AND (pg.is_anggota IS TRUE OR pg.is_pengurus IS TRUE)
  GROUP BY pg.profile_id HAVING count(*) > 1 ORDER BY pg.profile_id LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION 'Konflik KTB aktif pada profil %. Periksa penugasan sebelum mengulang migrasi.', bad_profile
      USING ERRCODE='23505', CONSTRAINT='profile_group_active_ktb_uq';
  END IF;
END
$preflight$;
--> statement-breakpoint
CREATE TABLE "bor_class" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "bor_class_name_ok" CHECK (length(trim("bor_class"."nama")) BETWEEN 1 AND 200)
);
--> statement-breakpoint
CREATE TABLE "bor_class_member" (
	"class_id" uuid NOT NULL,
	"profile_group_id" uuid NOT NULL,
	CONSTRAINT "bor_class_member_class_id_profile_group_id_pk" PRIMARY KEY("class_id","profile_group_id")
);
--> statement-breakpoint
CREATE TABLE "bor_class_officer" (
	"class_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	CONSTRAINT "bor_class_officer_class_id_profile_id_pk" PRIMARY KEY("class_id","profile_id")
);
--> statement-breakpoint
CREATE TABLE "sk_meeting" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"bor_class_id" uuid,
	"title" text NOT NULL,
	"meeting_date" date NOT NULL,
	"counted" boolean NOT NULL,
	"opens_at" timestamp with time zone,
	"closes_at" timestamp with time zone,
	"qr_token" text,
	"created_by" uuid NOT NULL,
	"cancelled_at" timestamp with time zone,
	"cancelled_by" uuid,
	"cancel_reason" text,
	CONSTRAINT "sk_meeting_qr_token_uq" UNIQUE("qr_token"),
	CONSTRAINT "sk_meeting_title_ok" CHECK (length(trim("sk_meeting"."title")) BETWEEN 1 AND 200),
	CONSTRAINT "sk_meeting_kind_ok" CHECK (("sk_meeting"."kind"='bor' AND "sk_meeting"."bor_class_id" IS NOT NULL AND "sk_meeting"."opens_at" IS NULL AND "sk_meeting"."closes_at" IS NULL AND "sk_meeting"."qr_token" IS NULL)
    OR ("sk_meeting"."kind"='qr' AND "sk_meeting"."bor_class_id" IS NULL AND "sk_meeting"."opens_at" IS NOT NULL AND "sk_meeting"."closes_at" IS NOT NULL
      AND "sk_meeting"."opens_at"<"sk_meeting"."closes_at" AND "sk_meeting"."qr_token" IS NOT NULL AND length(trim("sk_meeting"."qr_token"))>0)),
	CONSTRAINT "sk_meeting_cancellation_ok" CHECK (("sk_meeting"."cancelled_at" IS NULL AND "sk_meeting"."cancelled_by" IS NULL AND "sk_meeting"."cancel_reason" IS NULL)
    OR ("sk_meeting"."cancelled_at" IS NOT NULL AND "sk_meeting"."cancelled_by" IS NOT NULL AND "sk_meeting"."cancel_reason" IS NOT NULL AND length(trim("sk_meeting"."cancel_reason")) BETWEEN 1 AND 500))
);
--> statement-breakpoint
ALTER TABLE "absensi" ADD COLUMN "source_profile_group_id" uuid;
--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD COLUMN "meeting_id" uuid;
--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD COLUMN "cancelled_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD COLUMN "cancelled_by" uuid;
--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD COLUMN "cancel_reason" text;
--> statement-breakpoint
ALTER TABLE "group" ADD COLUMN "active_ktb" boolean GENERATED ALWAYS AS (is_active IS TRUE AND group_type_id IS NOT DISTINCT FROM '1ddb619d-66dc-4cab-bd1a-5b785052af82'::uuid) STORED;
--> statement-breakpoint
ALTER TABLE "profile_group" ADD COLUMN "group_active_ktb" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "profile_group" ADD COLUMN "active_ktb_profile_id" uuid GENERATED ALWAYS AS (CASE WHEN group_id IS NOT NULL AND group_active_ktb AND status='Aktif'
      AND (is_anggota IS TRUE OR is_pengurus IS TRUE) THEN profile_id END) STORED;
--> statement-breakpoint
ALTER TABLE "bor_class" ADD CONSTRAINT "bor_class_created_by_profile_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "bor_class_member" ADD CONSTRAINT "bor_class_member_class_id_bor_class_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."bor_class"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "bor_class_member" ADD CONSTRAINT "bor_class_member_profile_group_id_profile_group_id_fk" FOREIGN KEY ("profile_group_id") REFERENCES "public"."profile_group"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "bor_class_officer" ADD CONSTRAINT "bor_class_officer_class_id_bor_class_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."bor_class"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "bor_class_officer" ADD CONSTRAINT "bor_class_officer_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sk_meeting" ADD CONSTRAINT "sk_meeting_bor_class_id_bor_class_id_fk" FOREIGN KEY ("bor_class_id") REFERENCES "public"."bor_class"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sk_meeting" ADD CONSTRAINT "sk_meeting_created_by_profile_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sk_meeting" ADD CONSTRAINT "sk_meeting_cancelled_by_profile_id_fk" FOREIGN KEY ("cancelled_by") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "bor_class_member_assignment_idx" ON "bor_class_member" USING btree ("profile_group_id");
--> statement-breakpoint
CREATE INDEX "bor_class_officer_profile_idx" ON "bor_class_officer" USING btree ("profile_id");
--> statement-breakpoint
CREATE INDEX "sk_meeting_date_idx" ON "sk_meeting" USING btree ("meeting_date");
--> statement-breakpoint
CREATE INDEX "sk_meeting_bor_class_idx" ON "sk_meeting" USING btree ("bor_class_id");
--> statement-breakpoint
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_source_profile_group_id_profile_group_id_fk" FOREIGN KEY ("source_profile_group_id") REFERENCES "public"."profile_group"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD CONSTRAINT "absensi_sesi_meeting_id_sk_meeting_id_fk" FOREIGN KEY ("meeting_id") REFERENCES "public"."sk_meeting"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD CONSTRAINT "absensi_sesi_cancelled_by_profile_id_fk" FOREIGN KEY ("cancelled_by") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "absensi_sesi_meeting_group_uq" ON "absensi_sesi" USING btree ("meeting_id","group_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "group_ktb_state_uq" ON "group" USING btree ("id","active_ktb");
--> statement-breakpoint
-- Derive only the new guard field. Original group membership flags and status stay intact.
UPDATE profile_group pg SET group_active_ktb = true
FROM "group" g WHERE pg.group_id=g.id AND g.active_ktb;
--> statement-breakpoint
ALTER TABLE "profile_group" ADD CONSTRAINT "profile_group_ktb_state_fk" FOREIGN KEY ("group_id","group_active_ktb") REFERENCES "public"."group"("id","active_ktb") ON DELETE no action ON UPDATE cascade;
--> statement-breakpoint
ALTER TABLE "profile_group" ADD CONSTRAINT "profile_group_active_ktb_uq" UNIQUE("active_ktb_profile_id") DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD CONSTRAINT "absensi_sesi_cancellation_ok" CHECK (("absensi_sesi"."cancelled_at" IS NULL AND "absensi_sesi"."cancelled_by" IS NULL AND "absensi_sesi"."cancel_reason" IS NULL)
    OR ("absensi_sesi"."cancelled_at" IS NOT NULL AND "absensi_sesi"."cancelled_by" IS NOT NULL AND "absensi_sesi"."cancel_reason" IS NOT NULL AND length(trim("absensi_sesi"."cancel_reason")) BETWEEN 1 AND 500));
--> statement-breakpoint
-- Group moves take the current parent key on insert or reassignment; the composite FK
-- handles subsequent reclassification using PostgreSQL's concurrent referential checks.
CREATE FUNCTION public.set_profile_group_ktb_state() RETURNS trigger LANGUAGE plpgsql AS $body$
BEGIN
  NEW.group_active_ktb := coalesce((
    SELECT g.active_ktb FROM public."group" g WHERE g.id=NEW.group_id FOR KEY SHARE
  ), false);
  RETURN NEW;
END
$body$;
--> statement-breakpoint
CREATE TRIGGER profile_group_set_ktb_state
BEFORE INSERT OR UPDATE OF group_id ON public.profile_group FOR EACH ROW
EXECUTE FUNCTION public.set_profile_group_ktb_state();
