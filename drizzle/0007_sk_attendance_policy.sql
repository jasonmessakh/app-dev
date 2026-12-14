CREATE TABLE "absensi_family_link" (
	"sesi_id" uuid NOT NULL,
	"child_profile_id" uuid NOT NULL,
	"companion_profile_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"family_role" text NOT NULL,
	CONSTRAINT "absensi_family_link_pk" PRIMARY KEY("sesi_id","child_profile_id","companion_profile_id"),
	CONSTRAINT "absensi_family_distinct_ok" CHECK ("absensi_family_link"."child_profile_id" <> "absensi_family_link"."companion_profile_id"),
	CONSTRAINT "absensi_family_role_ok" CHECK (length(trim("absensi_family_link"."family_role")) > 0)
);
--> statement-breakpoint
CREATE TABLE "absensi_guest" (
	"sesi_id" uuid NOT NULL,
	"child_profile_id" uuid NOT NULL,
	"nama" text NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "absensi_guest_pk" PRIMARY KEY("sesi_id","child_profile_id"),
	CONSTRAINT "absensi_guest_name_ok" CHECK (length(trim("absensi_guest"."nama")) BETWEEN 1 AND 160),
	CONSTRAINT "absensi_guest_version_ok" CHECK ("absensi_guest"."version" >= 0)
);
--> statement-breakpoint
CREATE TABLE "group_type_attendance_policy" (
	"type_id" uuid PRIMARY KEY NOT NULL,
	"include_officers" boolean NOT NULL,
	"split_officers" boolean NOT NULL,
	"track_companions" boolean NOT NULL,
	"child_class" boolean NOT NULL,
	"version" integer NOT NULL,
	CONSTRAINT "group_policy_version_ok" CHECK ("group_type_attendance_policy"."version" >= 1),
	CONSTRAINT "group_policy_officers_ok" CHECK (NOT "group_type_attendance_policy"."split_officers" OR "group_type_attendance_policy"."include_officers"),
	CONSTRAINT "group_policy_companions_ok" CHECK (NOT "group_type_attendance_policy"."track_companions" OR "group_type_attendance_policy"."child_class")
);
--> statement-breakpoint
ALTER TABLE "absensi" ADD COLUMN "participant_kind" text;--> statement-breakpoint
ALTER TABLE "absensi" ADD COLUMN "family_id" uuid;--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD COLUMN "policy_snapshot" jsonb;--> statement-breakpoint
ALTER TABLE "profile_group" ADD COLUMN "auto_companion" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "absensi_family_link" ADD CONSTRAINT "absensi_family_link_family_id_family_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."family"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi_family_link" ADD CONSTRAINT "absensi_family_child_fk" FOREIGN KEY ("sesi_id","child_profile_id") REFERENCES "public"."absensi"("sesi_id","profile_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi_family_link" ADD CONSTRAINT "absensi_family_companion_fk" FOREIGN KEY ("sesi_id","companion_profile_id") REFERENCES "public"."absensi"("sesi_id","profile_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi_guest" ADD CONSTRAINT "absensi_guest_child_fk" FOREIGN KEY ("sesi_id","child_profile_id") REFERENCES "public"."absensi"("sesi_id","profile_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_type_attendance_policy" ADD CONSTRAINT "group_type_attendance_policy_type_id_group_type_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."group_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_family_id_family_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."family"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_participant_kind_ok" CHECK ("absensi"."participant_kind" IN ('member', 'child', 'teacher', 'companion', 'officer'));--> statement-breakpoint
ALTER TABLE "profile_group" ADD CONSTRAINT "profile_group_auto_companion_ok" CHECK (NOT "profile_group"."auto_companion" OR "profile_group"."is_pendamping" IS TRUE);--> statement-breakpoint
CREATE VIEW "public"."group_type_attendance_settings" AS (
  WITH defaults AS (
    SELECT id,
           id IN ('9d34d017-c04f-4d81-b670-d7ab6d2068cd',
                  'bd5ba3eb-9315-4d77-9e55-f34e6cf6602c',
                  'c765e554-95c6-4a54-a250-c0bdaff60716') AS child_class,
           id = '9d34d017-c04f-4d81-b670-d7ab6d2068cd' AS track_companions
      FROM group_type
  )
  SELECT d.id AS type_id, coalesce(p.include_officers, true) AS include_officers,
         coalesce(p.split_officers, d.child_class) AS split_officers,
         coalesce(p.track_companions, d.track_companions) AS track_companions,
         coalesce(p.child_class, d.child_class) AS child_class, coalesce(p.version, 0) AS version
    FROM defaults d LEFT JOIN group_type_attendance_policy p ON p.type_id=d.id
);--> statement-breakpoint
CREATE VIEW "public"."group_attendance_policy" AS (
  SELECT g.id AS group_id, g.group_type_id AS type_id,
         coalesce(p.include_officers, false) AS include_officers,
         coalesce(p.split_officers, false) AS split_officers,
         coalesce(p.track_companions, false) AS track_companions,
         coalesce(p.child_class, false) AS child_class, coalesce(p.version, 0) AS version
    FROM "group" g LEFT JOIN group_type_attendance_settings p ON p.type_id=g.group_type_id
);
