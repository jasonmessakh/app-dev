CREATE TABLE "absensi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sesi_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"nama_peserta" text NOT NULL,
	"is_masuk" boolean,
	"catatan" text,
	"alasan_id" uuid,
	"alasan_label" text,
	"dicatat_oleh_profile_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "absensi_keterangan_ok" CHECK (("absensi"."is_masuk" IS TRUE OR "absensi"."catatan" IS NULL)
    AND ("absensi"."is_masuk" IS FALSE OR "absensi"."alasan_id" IS NULL)
    AND (("absensi"."alasan_id" IS NULL) = ("absensi"."alasan_label" IS NULL)))
);
--> statement-breakpoint
CREATE TABLE "absensi_alasan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" text NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "absensi_sesi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"tanggal_wib" date NOT NULL,
	"sesi_ke_hari_ini" integer NOT NULL,
	"dihitung" boolean NOT NULL,
	"nama" text,
	"dibuat_oleh_profile_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "absensi_sesi_seq_ok" CHECK ("absensi_sesi"."sesi_ke_hari_ini" > 0),
	CONSTRAINT "absensi_sesi_nama_ok" CHECK ("absensi_sesi"."dihitung" OR coalesce(length(trim("absensi_sesi"."nama")), 0) > 0)
);
--> statement-breakpoint
CREATE TABLE "sk_wa_template" (
	"action_key" text PRIMARY KEY NOT NULL,
	"body" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_sesi_id_absensi_sesi_id_fk" FOREIGN KEY ("sesi_id") REFERENCES "public"."absensi_sesi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_alasan_id_absensi_alasan_id_fk" FOREIGN KEY ("alasan_id") REFERENCES "public"."absensi_alasan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_dicatat_oleh_profile_id_profile_id_fk" FOREIGN KEY ("dicatat_oleh_profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD CONSTRAINT "absensi_sesi_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi_sesi" ADD CONSTRAINT "absensi_sesi_dibuat_oleh_profile_id_profile_id_fk" FOREIGN KEY ("dibuat_oleh_profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "absensi_sesi_peserta_uq" ON "absensi" USING btree ("sesi_id","profile_id");--> statement-breakpoint
CREATE UNIQUE INDEX "absensi_alasan_label_uq" ON "absensi_alasan" USING btree (lower(trim("label")));--> statement-breakpoint
CREATE UNIQUE INDEX "absensi_sesi_group_day_seq" ON "absensi_sesi" USING btree ("group_id","tanggal_wib","sesi_ke_hari_ini");
--> statement-breakpoint
INSERT INTO absensi_alasan(label, urutan) VALUES ('Sakit', 1), ('Izin keluarga', 2), ('Tanpa kabar', 3);
