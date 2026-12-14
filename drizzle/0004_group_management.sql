CREATE TABLE "group_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" uuid NOT NULL,
	"group_id" uuid,
	"type_id" uuid,
	"profile_id" uuid,
	"action" text NOT NULL,
	"reason" text,
	"before_state" jsonb,
	"after_state" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "group_type" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "group_history" ADD CONSTRAINT "group_history_actor_id_auth_account_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."auth_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_history" ADD CONSTRAINT "group_history_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_history" ADD CONSTRAINT "group_history_type_id_group_type_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."group_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_history" ADD CONSTRAINT "group_history_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "group_history_group_time_idx" ON "group_history" USING btree ("group_id","created_at");