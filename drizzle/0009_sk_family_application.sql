ALTER TABLE "visi_misi" ALTER COLUMN "tgl_lahir_ayah" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "visi_misi" ALTER COLUMN "tgl_lahir_ibu" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "visi_misi" ALTER COLUMN "tgl_anniversary" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "visi_misi" ADD COLUMN "family_id" uuid;--> statement-breakpoint
ALTER TABLE "visi_misi" ADD COLUMN "owner_profile_id" uuid;--> statement-breakpoint
ALTER TABLE "visi_misi" ADD COLUMN "period_id" uuid;--> statement-breakpoint
ALTER TABLE "visi_misi" ADD CONSTRAINT "visi_misi_family_id_family_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."family"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visi_misi" ADD CONSTRAINT "visi_misi_owner_profile_id_profile_id_fk" FOREIGN KEY ("owner_profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visi_misi" ADD CONSTRAINT "visi_misi_period_id_setting_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."setting"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "visi_misi_family_period_uq" ON "visi_misi" USING btree ("family_id","period_id");--> statement-breakpoint
ALTER TABLE "visi_misi" ADD CONSTRAINT "visi_misi_member_context" CHECK (num_nonnulls("visi_misi"."family_id", "visi_misi"."owner_profile_id", "visi_misi"."period_id") IN (0,3));