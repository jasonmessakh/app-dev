CREATE TYPE "public"."role_kelompok" AS ENUM('member', 'staff', 'admin');--> statement-breakpoint
CREATE TABLE "absensi_calon_sk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"jadwal_id" uuid NOT NULL,
	"registration_sk_id" uuid NOT NULL,
	"hadir_ayah" boolean DEFAULT false,
	"hadir_ibu" boolean DEFAULT false,
	"catatan" text,
	"dicatat_oleh" uuid
);
--> statement-breakpoint
CREATE TABLE "event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"event_name" text,
	"semester" text,
	"event_ke_berapa" integer,
	"event_date" timestamp,
	"is_event_gabungan" boolean,
	"event_type_id" uuid
);
--> statement-breakpoint
CREATE TABLE "event_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"group_id" uuid,
	"event_id" uuid
);
--> statement-breakpoint
CREATE TABLE "event_type" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"event_type_name" text
);
--> statement-breakpoint
CREATE TABLE "family" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"family_name" text,
	"family_address" text,
	"marriage_date" date
);
--> statement-breakpoint
CREATE TABLE "group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"group_name" text,
	"group_description" text,
	"group_type_id" uuid,
	"foto_group" text,
	"info_group" text,
	"ketua_group" text,
	"group_sorting" integer,
	"jumlah_pertemuan" integer,
	"is_active" boolean
);
--> statement-breakpoint
CREATE TABLE "group_type" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"group_type_name" text,
	"group_type_parent_id" uuid,
	"is_parent" boolean,
	"group_type_sorting" integer
);
--> statement-breakpoint
CREATE TABLE "jadwal_calon_sk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"judul" text NOT NULL,
	"tanggal" timestamp NOT NULL,
	"lokasi" text,
	"keterangan" text
);
--> statement-breakpoint
CREATE TABLE "message_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"registration_sk_id" uuid,
	"penerima" text,
	"channel" text,
	"link" text,
	"status" text
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"foto_profile" text,
	"full_name" text,
	"counter" integer,
	"member_code" integer,
	"va_account" text,
	"first_name" text,
	"last_name" text,
	"gender" text,
	"birthday" date,
	"agama" text,
	"profile_hp" text,
	"profile_email" text,
	"alamat_rumah" text,
	"relationship_status" text,
	"gereja" text,
	"pelayanan" text,
	"alat_musik" text,
	"lap_janji_iman" text,
	"user_id" uuid,
	"is_member" boolean,
	"is_konseling" boolean,
	"is_role_admin" boolean,
	"is_role_interviewer" boolean,
	"is_role_konselor" boolean,
	"is_role_konselor_admin" boolean,
	"is_role_child" boolean,
	"is_role_super_admin" boolean,
	"is_role_atasan1" boolean,
	"is_role_atasan2" boolean,
	"is_role_karyawan" boolean,
	"is_role_hrd" boolean,
	"is_role_finance" boolean,
	"is_janji_iman" boolean,
	"is_re_reg" boolean,
	"is_maintenance" boolean
);
--> statement-breakpoint
CREATE TABLE "profile_family" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"profile_id" uuid,
	"family_id" uuid,
	"family_role_name" text
);
--> statement-breakpoint
CREATE TABLE "profile_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"profile_id" uuid,
	"group_id" uuid,
	"is_pendamping" boolean,
	"is_anggota" boolean,
	"is_pengurus" boolean,
	"status" text
);
--> statement-breakpoint
CREATE TABLE "registration_sk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"visi_misi_id" uuid,
	"spouse" text,
	"pilih_sk" text,
	"periode" text,
	"payment" text,
	"visi_misi" text,
	"payment_proof" text,
	"full_name_husband" text,
	"hp_husband" text,
	"full_name_wife" text,
	"hp_wife" text,
	"marriage_date" date,
	"address" text,
	"address2" text,
	"husband_address_work_daily_activities" text,
	"wife_address_work_daily_activities" text,
	"fill_form_is" text,
	"know_sk_from" text,
	"hopes" text,
	"difficulties_challenges" text,
	"notes" text,
	"status" text DEFAULT 'diajukan',
	"is_member" boolean
);
--> statement-breakpoint
CREATE TABLE "registration_sk_children" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"registration_sk_id" uuid,
	"no_child" integer,
	"full_name_child" text,
	"birthday" date,
	"gender" text,
	"is_register" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "registration_sk_interviewer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"registration_sk_id" uuid,
	"profile_id" uuid,
	"event_date" timestamp,
	"lokasi" text,
	"status" text DEFAULT 'dijadwalkan'
);
--> statement-breakpoint
CREATE TABLE "registration_sk_parents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"registration_sk_id" uuid,
	"parents_role" text,
	"full_name_parents" text,
	"hp_parents" text,
	"email_parents" text,
	"birthday_parents" date,
	"answers" jsonb,
	"token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"is_fill" boolean DEFAULT false,
	CONSTRAINT "registration_sk_parents_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "registration_sk_reference" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"registration_sk_id" uuid,
	"no_reference" integer,
	"full_name_reference" text,
	"hp_reference" text,
	"email_reference" text,
	"relationship_reference" text,
	"answers" jsonb,
	"token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"is_fill" boolean DEFAULT false,
	CONSTRAINT "registration_sk_reference_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "setting" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"category" text NOT NULL,
	"label" text NOT NULL,
	"value" text,
	"extra" jsonb,
	"sorting" integer DEFAULT 0,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"email" text,
	"password" text,
	"firebase_id" text,
	"fcm_token" text,
	"email_verified" boolean,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "visi_misi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"alamat_lengkap" text NOT NULL,
	"nama_ayah" text NOT NULL,
	"wa_ayah" text NOT NULL,
	"email_ayah" text NOT NULL,
	"tgl_lahir_ayah" date NOT NULL,
	"nama_ibu" text NOT NULL,
	"wa_ibu" text NOT NULL,
	"email_ibu" text NOT NULL,
	"tgl_lahir_ibu" date NOT NULL,
	"tgl_anniversary" date NOT NULL,
	"pilih_sk_id" uuid,
	"nama_anak" text NOT NULL,
	"tgl_lahir_anak" date NOT NULL,
	"kelas_anak" text,
	"sekolah_anak" text,
	"nama_kakak1" text,
	"tgl_lahir_kakak1" date,
	"kelas_kakak1" text,
	"sekolah_kakak1" text,
	"nama_kakak2" text,
	"tgl_lahir_kakak2" date,
	"kelas_kakak2" text,
	"sekolah_kakak2" text,
	"jadwal_visi_misi_id" uuid,
	"riwayat_visi_misi_bpe" text,
	"alasan" text NOT NULL,
	"pertanyaan" text,
	"anggota_jemaat" text,
	"beribadah_di" text,
	"status" text DEFAULT 'baru' NOT NULL,
	"registration_sk_id" uuid
);
--> statement-breakpoint
CREATE TABLE "form" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"intro" text,
	"active_version_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "form_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "form_answer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"response_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"key" text NOT NULL,
	"value" jsonb
);
--> statement-breakpoint
CREATE TABLE "form_question" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"section_id" uuid NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"type" text NOT NULL,
	"help" text,
	"options" jsonb,
	"options_from" text,
	"required" boolean DEFAULT false NOT NULL,
	"show_if" jsonb,
	"sorting" integer DEFAULT 0 NOT NULL,
	"is_locked" boolean DEFAULT false NOT NULL,
	"core_column" text,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "form_response" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_code" text NOT NULL,
	"version_id" uuid NOT NULL,
	"subject_type" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "form_section" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"sorting" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "form_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"active" boolean DEFAULT true NOT NULL,
	"must_change_password" boolean DEFAULT false NOT NULL,
	"password_hash" text NOT NULL,
	"roles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"profile_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_account_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "auth_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"account_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_session_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "interview_schedule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"registration_sk_id" uuid NOT NULL,
	"interviewer_id" uuid NOT NULL,
	"interviewer_profile_id" uuid,
	"scheduled_at" timestamp with time zone NOT NULL,
	"mode" text DEFAULT 'onsite' NOT NULL,
	"location" text,
	"meeting_link" text,
	"status" text DEFAULT 'terjadwal' NOT NULL,
	"notes" text,
	"recommendation" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "login_limit" (
	"email" text PRIMARY KEY NOT NULL,
	"attempts" integer NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"registration_sk_id" uuid NOT NULL,
	"hadir" boolean DEFAULT false NOT NULL,
	"recorded_by" uuid,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"location" text,
	"sk" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daftar_ulang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"registration_sk_id" uuid NOT NULL,
	"token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"data" jsonb,
	"status" text DEFAULT 'menunggu' NOT NULL,
	"is_fill" boolean DEFAULT false NOT NULL,
	"filled_at" timestamp with time zone,
	"family_id" uuid,
	"activated_at" timestamp with time zone,
	"activated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daftar_ulang_registration_sk_id_unique" UNIQUE("registration_sk_id"),
	CONSTRAINT "daftar_ulang_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "persembahan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"periode" text NOT NULL,
	"profile_id" uuid NOT NULL,
	"virtual_account" text,
	"jumlah_komitmen_persembahan" integer,
	"status" text DEFAULT 'aktif'
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"modul" text NOT NULL,
	"action" text NOT NULL,
	"entity" text,
	"entity_id" text,
	"detail" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"modul" text NOT NULL,
	"message" text NOT NULL,
	"link" text,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_role" (
	"profile_id" uuid NOT NULL,
	"role_code" text NOT NULL,
	"granted_by" uuid,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_role_profile_id_role_code_pk" PRIMARY KEY("profile_id","role_code")
);
--> statement-breakpoint
CREATE TABLE "role" (
	"code" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"kelompok" "role_kelompok" NOT NULL,
	"modul" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sk_cabang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kode" text NOT NULL,
	"nama" text NOT NULL,
	"lokasi" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sk_cabang_kode_unique" UNIQUE("kode")
);
--> statement-breakpoint
CREATE TABLE "hr_allocation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"entitlement_id" uuid NOT NULL,
	"amount" numeric(6, 2) NOT NULL,
	CONSTRAINT "hr_allocation_uq" UNIQUE("request_id","entitlement_id"),
	CONSTRAINT "hr_allocation_amount_ck" CHECK ("hr_allocation"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "hr_assignment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"department_id" text NOT NULL,
	"effective_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_assignment_uq" UNIQUE("employee_id","effective_on")
);
--> statement-breakpoint
CREATE TABLE "hr_attachment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"file_key" text NOT NULL,
	"file_name" text NOT NULL,
	"mime" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_attachment_request_id_unique" UNIQUE("request_id"),
	CONSTRAINT "hr_attachment_size_ck" CHECK ("hr_attachment"."size_bytes" <= 5242880)
);
--> statement-breakpoint
CREATE TABLE "hr_calendar_day" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"department_id" text,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_calendar_day_uq" UNIQUE NULLS NOT DISTINCT("date","department_id"),
	CONSTRAINT "hr_calendar_day_kind_ck" CHECK ("hr_calendar_day"."kind" IN ('NATIONAL','FOUNDATION','COLLECTIVE'))
);
--> statement-breakpoint
CREATE TABLE "hr_calendar_year" (
	"year" integer PRIMARY KEY NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "hr_calendar_year_ck" CHECK ("hr_calendar_year"."year" BETWEEN 2020 AND 2100)
);
--> statement-breakpoint
CREATE TABLE "hr_decision" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"action" text NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_department" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"off_days" integer[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_employee" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"code" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_employee_profile_id_unique" UNIQUE("profile_id"),
	CONSTRAINT "hr_employee_code_unique" UNIQUE("code"),
	CONSTRAINT "hr_employee_dates_ck" CHECK ("hr_employee"."ends_on" IS NULL OR "hr_employee"."ends_on" >= "hr_employee"."starts_on")
);
--> statement-breakpoint
CREATE TABLE "hr_entitlement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"year" integer NOT NULL,
	"bucket" text NOT NULL,
	"usable_until" date NOT NULL,
	CONSTRAINT "hr_entitlement_uq" UNIQUE("employee_id","year","bucket"),
	CONSTRAINT "hr_entitlement_bucket_ck" CHECK ("hr_entitlement"."bucket" IN ('FREE','MANDATORY'))
);
--> statement-breakpoint
CREATE TABLE "hr_evaluation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"evaluator_id" uuid,
	"periode" text NOT NULL,
	"nilai_akhir" numeric(5, 2),
	"status" text DEFAULT 'draft' NOT NULL,
	"catatan" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_evaluation_uq" UNIQUE("employee_id","periode"),
	CONSTRAINT "hr_evaluation_periode_ck" CHECK ("hr_evaluation"."periode" ~ '^[0-9]{4}-S[12]$'),
	CONSTRAINT "hr_evaluation_status_ck" CHECK ("hr_evaluation"."status" IN ('draft','diajukan','final'))
);
--> statement-breakpoint
CREATE TABLE "hr_evaluation_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"evaluation_id" uuid NOT NULL,
	"objective" text NOT NULL,
	"bobot" numeric(5, 2) NOT NULL,
	"rating" numeric(4, 2),
	"catatan" text,
	"sorting" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_leave_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entitlement_id" uuid NOT NULL,
	"request_id" uuid,
	"event" text NOT NULL,
	"available_delta" numeric(7, 2) DEFAULT '0' NOT NULL,
	"reserved_delta" numeric(7, 2) DEFAULT '0' NOT NULL,
	"used_delta" numeric(7, 2) DEFAULT '0' NOT NULL,
	"expired_delta" numeric(7, 2) DEFAULT '0' NOT NULL,
	"reason" text NOT NULL,
	"actor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_ledger_uq" UNIQUE("request_id","entitlement_id","event")
);
--> statement-breakpoint
CREATE TABLE "hr_leave_type" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"active" boolean DEFAULT false NOT NULL,
	"deduction" text DEFAULT 'NONE' NOT NULL,
	"counting" text DEFAULT 'WORKING' NOT NULL,
	"max_days" numeric(6, 2) DEFAULT '30' NOT NULL,
	"proof_after" numeric(6, 2) DEFAULT '0' NOT NULL,
	"backdate_days" integer DEFAULT 0 NOT NULL,
	"half_day" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "hr_leave_type_cat_ck" CHECK ("hr_leave_type"."category" IN ('CUTI','SAKIT','IZIN')),
	CONSTRAINT "hr_leave_type_ded_ck" CHECK ("hr_leave_type"."deduction" IN ('FREE','NONE')),
	CONSTRAINT "hr_leave_type_cnt_ck" CHECK ("hr_leave_type"."counting" IN ('WORKING','CALENDAR')),
	CONSTRAINT "hr_leave_type_max_ck" CHECK ("hr_leave_type"."max_days" > 0 AND "hr_leave_type"."backdate_days" >= 0)
);
--> statement-breakpoint
CREATE TABLE "hr_mandatory_batch" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"department_id" text NOT NULL,
	"year" integer NOT NULL,
	"dates" date[] NOT NULL,
	"actor_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_policy" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"department_id" text NOT NULL,
	"year" integer NOT NULL,
	"free_quota" numeric(6, 2) NOT NULL,
	"mandatory_quota" numeric(6, 2) NOT NULL,
	"expiry_date" date NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "hr_policy_uq" UNIQUE("department_id","year"),
	CONSTRAINT "hr_policy_quota_ck" CHECK ("hr_policy"."free_quota" >= 0 AND "hr_policy"."mandatory_quota" >= 0),
	CONSTRAINT "hr_policy_expiry_ck" CHECK ("hr_policy"."expiry_date" >= make_date("hr_policy"."year", 12, 31))
);
--> statement-breakpoint
CREATE TABLE "hr_reporting_line" (
	"employee_id" uuid PRIMARY KEY NOT NULL,
	"manager_id" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_reporting_self_ck" CHECK ("hr_reporting_line"."employee_id" <> "hr_reporting_line"."manager_id")
);
--> statement-breakpoint
CREATE TABLE "hr_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"type_id" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"fraction" numeric(3, 2) NOT NULL,
	"segment" text NOT NULL,
	"reason" text NOT NULL,
	"status" text NOT NULL,
	"source" text DEFAULT 'PERSONAL' NOT NULL,
	"assigned_approver" uuid,
	"snapshot" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_request_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "hr_request_dates_ck" CHECK ("hr_request"."end_date" >= "hr_request"."start_date"),
	CONSTRAINT "hr_request_fraction_ck" CHECK ("hr_request"."fraction" IN (0.5, 1)),
	CONSTRAINT "hr_request_segment_ck" CHECK ("hr_request"."segment" IN ('FULL','AM','PM')),
	CONSTRAINT "hr_request_status_ck" CHECK ("hr_request"."status" IN ('PENDING','APPROVED','REJECTED','WITHDRAWN','CANCEL_REQUESTED','CANCELLED')),
	CONSTRAINT "hr_request_source_ck" CHECK ("hr_request"."source" IN ('PERSONAL','MANDATORY'))
);
--> statement-breakpoint
CREATE TABLE "hr_request_day" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"employee_id" uuid NOT NULL,
	"date" date NOT NULL,
	"fraction" numeric(3, 2) NOT NULL,
	"department_id" text NOT NULL,
	CONSTRAINT "hr_request_day_uq" UNIQUE("request_id","date"),
	CONSTRAINT "hr_request_day_fraction_ck" CHECK ("hr_request_day"."fraction" > 0 AND "hr_request_day"."fraction" <= 1)
);
--> statement-breakpoint
ALTER TABLE "absensi_calon_sk" ADD CONSTRAINT "absensi_calon_sk_jadwal_id_jadwal_calon_sk_id_fk" FOREIGN KEY ("jadwal_id") REFERENCES "public"."jadwal_calon_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi_calon_sk" ADD CONSTRAINT "absensi_calon_sk_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "absensi_calon_sk" ADD CONSTRAINT "absensi_calon_sk_dicatat_oleh_profile_id_fk" FOREIGN KEY ("dicatat_oleh") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_event_type_id_event_type_id_fk" FOREIGN KEY ("event_type_id") REFERENCES "public"."event_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_group" ADD CONSTRAINT "event_group_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_group" ADD CONSTRAINT "event_group_event_id_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."event"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group" ADD CONSTRAINT "group_group_type_id_group_type_id_fk" FOREIGN KEY ("group_type_id") REFERENCES "public"."group_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_log" ADD CONSTRAINT "message_log_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_family" ADD CONSTRAINT "profile_family_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_family" ADD CONSTRAINT "profile_family_family_id_family_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."family"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_group" ADD CONSTRAINT "profile_group_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_group" ADD CONSTRAINT "profile_group_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_sk" ADD CONSTRAINT "registration_sk_visi_misi_id_visi_misi_id_fk" FOREIGN KEY ("visi_misi_id") REFERENCES "public"."visi_misi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_sk_children" ADD CONSTRAINT "registration_sk_children_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_sk_interviewer" ADD CONSTRAINT "registration_sk_interviewer_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_sk_interviewer" ADD CONSTRAINT "registration_sk_interviewer_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_sk_parents" ADD CONSTRAINT "registration_sk_parents_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_sk_reference" ADD CONSTRAINT "registration_sk_reference_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visi_misi" ADD CONSTRAINT "visi_misi_pilih_sk_id_setting_id_fk" FOREIGN KEY ("pilih_sk_id") REFERENCES "public"."setting"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visi_misi" ADD CONSTRAINT "visi_misi_jadwal_visi_misi_id_setting_id_fk" FOREIGN KEY ("jadwal_visi_misi_id") REFERENCES "public"."setting"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_answer" ADD CONSTRAINT "form_answer_response_id_form_response_id_fk" FOREIGN KEY ("response_id") REFERENCES "public"."form_response"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_answer" ADD CONSTRAINT "form_answer_question_id_form_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."form_question"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_question" ADD CONSTRAINT "form_question_version_id_form_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."form_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_question" ADD CONSTRAINT "form_question_section_id_form_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."form_section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_response" ADD CONSTRAINT "form_response_version_id_form_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."form_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_section" ADD CONSTRAINT "form_section_version_id_form_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."form_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_version" ADD CONSTRAINT "form_version_form_id_form_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."form"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_account" ADD CONSTRAINT "auth_account_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_account_id_auth_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."auth_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_schedule" ADD CONSTRAINT "interview_schedule_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_schedule" ADD CONSTRAINT "interview_schedule_interviewer_id_auth_account_id_fk" FOREIGN KEY ("interviewer_id") REFERENCES "public"."auth_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_schedule" ADD CONSTRAINT "interview_schedule_interviewer_profile_id_profile_id_fk" FOREIGN KEY ("interviewer_profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_record" ADD CONSTRAINT "attendance_record_session_id_attendance_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."attendance_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_record" ADD CONSTRAINT "attendance_record_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_record" ADD CONSTRAINT "attendance_record_recorded_by_auth_account_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."auth_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daftar_ulang" ADD CONSTRAINT "daftar_ulang_registration_sk_id_registration_sk_id_fk" FOREIGN KEY ("registration_sk_id") REFERENCES "public"."registration_sk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daftar_ulang" ADD CONSTRAINT "daftar_ulang_activated_by_auth_account_id_fk" FOREIGN KEY ("activated_by") REFERENCES "public"."auth_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "persembahan" ADD CONSTRAINT "persembahan_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_role" ADD CONSTRAINT "profile_role_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_role" ADD CONSTRAINT "profile_role_role_code_role_code_fk" FOREIGN KEY ("role_code") REFERENCES "public"."role"("code") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "profile_role" ADD CONSTRAINT "profile_role_granted_by_profile_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."profile"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_allocation" ADD CONSTRAINT "hr_allocation_request_id_hr_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_request"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_allocation" ADD CONSTRAINT "hr_allocation_entitlement_id_hr_entitlement_id_fk" FOREIGN KEY ("entitlement_id") REFERENCES "public"."hr_entitlement"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_assignment" ADD CONSTRAINT "hr_assignment_employee_id_hr_employee_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_assignment" ADD CONSTRAINT "hr_assignment_department_id_hr_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_department"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_attachment" ADD CONSTRAINT "hr_attachment_request_id_hr_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_request"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_calendar_day" ADD CONSTRAINT "hr_calendar_day_department_id_hr_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_department"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_decision" ADD CONSTRAINT "hr_decision_request_id_hr_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_request"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_decision" ADD CONSTRAINT "hr_decision_actor_id_profile_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employee" ADD CONSTRAINT "hr_employee_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_entitlement" ADD CONSTRAINT "hr_entitlement_employee_id_hr_employee_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_evaluation" ADD CONSTRAINT "hr_evaluation_employee_id_hr_employee_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_evaluation" ADD CONSTRAINT "hr_evaluation_evaluator_id_hr_employee_id_fk" FOREIGN KEY ("evaluator_id") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_evaluation_item" ADD CONSTRAINT "hr_evaluation_item_evaluation_id_hr_evaluation_id_fk" FOREIGN KEY ("evaluation_id") REFERENCES "public"."hr_evaluation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_leave_ledger" ADD CONSTRAINT "hr_leave_ledger_entitlement_id_hr_entitlement_id_fk" FOREIGN KEY ("entitlement_id") REFERENCES "public"."hr_entitlement"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_leave_ledger" ADD CONSTRAINT "hr_leave_ledger_request_id_hr_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_request"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_leave_ledger" ADD CONSTRAINT "hr_leave_ledger_actor_id_profile_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_mandatory_batch" ADD CONSTRAINT "hr_mandatory_batch_department_id_hr_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_department"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_mandatory_batch" ADD CONSTRAINT "hr_mandatory_batch_actor_id_profile_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_policy" ADD CONSTRAINT "hr_policy_department_id_hr_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_department"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_reporting_line" ADD CONSTRAINT "hr_reporting_line_employee_id_hr_employee_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_reporting_line" ADD CONSTRAINT "hr_reporting_line_manager_id_hr_employee_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request" ADD CONSTRAINT "hr_request_employee_id_hr_employee_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request" ADD CONSTRAINT "hr_request_type_id_hr_leave_type_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."hr_leave_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request" ADD CONSTRAINT "hr_request_assigned_approver_hr_employee_id_fk" FOREIGN KEY ("assigned_approver") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request_day" ADD CONSTRAINT "hr_request_day_request_id_hr_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_request"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request_day" ADD CONSTRAINT "hr_request_day_employee_id_hr_employee_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_request_day" ADD CONSTRAINT "hr_request_day_department_id_hr_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_department"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_family_uq" ON "profile_family" USING btree ("profile_id","family_id");--> statement-breakpoint
CREATE INDEX "profile_family_family_idx" ON "profile_family" USING btree ("family_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_group_uq" ON "profile_group" USING btree ("profile_id","group_id");--> statement-breakpoint
CREATE INDEX "profile_group_group_idx" ON "profile_group" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "setting_category_idx" ON "setting" USING btree ("category");--> statement-breakpoint
CREATE UNIQUE INDEX "form_answer_uq" ON "form_answer" USING btree ("response_id","question_id");--> statement-breakpoint
CREATE UNIQUE INDEX "form_question_key_uq" ON "form_question" USING btree ("version_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "form_version_uq" ON "form_version" USING btree ("form_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_account_profile_uq" ON "auth_account" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "interview_interviewer_idx" ON "interview_schedule" USING btree ("interviewer_id","scheduled_at");--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_uq" ON "attendance_record" USING btree ("session_id","registration_sk_id");--> statement-breakpoint
CREATE UNIQUE INDEX "persembahan_periode_profile_uq" ON "persembahan" USING btree ("periode","profile_id");--> statement-breakpoint
CREATE INDEX "audit_entity_idx" ON "audit_log" USING btree ("entity","entity_id");--> statement-breakpoint
CREATE INDEX "audit_created_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "notification_user_idx" ON "notification" USING btree ("user_id","read_at");--> statement-breakpoint
CREATE INDEX "profile_role_role_idx" ON "profile_role" USING btree ("role_code");--> statement-breakpoint
CREATE INDEX "hr_decision_request_idx" ON "hr_decision" USING btree ("request_id");--> statement-breakpoint
CREATE INDEX "hr_evaluation_item_eval_idx" ON "hr_evaluation_item" USING btree ("evaluation_id");--> statement-breakpoint
CREATE INDEX "hr_ledger_entitlement_idx" ON "hr_leave_ledger" USING btree ("entitlement_id");--> statement-breakpoint
CREATE INDEX "hr_request_employee_status_idx" ON "hr_request" USING btree ("employee_id","status");--> statement-breakpoint
CREATE INDEX "hr_request_approver_idx" ON "hr_request" USING btree ("assigned_approver","status");--> statement-breakpoint
CREATE INDEX "hr_request_day_report_idx" ON "hr_request_day" USING btree ("date","department_id");