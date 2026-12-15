# Kamus data fisik

Sumber metadata: `drizzle/meta/0009_snapshot.json`. Tipe, nullability, default, indeks dan constraint mengikuti snapshot. Kolom tanpa default ditandai dengan tanda pisah. Lihat migrations.md untuk kedua view SQL.

Enum `role_kelompok` = `member`, `staff`, `admin`.

## attendance_record

Deklarasi `src/db/schema-admin.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `session_id` | `uuid` | wajib | — |  |
| `registration_sk_id` | `uuid` | wajib | — |  |
| `hadir` | `boolean` | wajib | `false` |  |
| `recorded_by` | `uuid` | opsional | — |  |
| `recorded_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique index `attendance_uq` menggunakan btree (session_id, registration_sk_id)

## attendance_session

Deklarasi `src/db/schema-admin.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `title` | `text` | wajib | — |  |
| `starts_at` | `timestamp with time zone` | wajib | — |  |
| `location` | `text` | opsional | — |  |
| `sk` | `text` | opsional | — |  |
| `notes` | `text` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

## daftar_ulang

Deklarasi `src/db/schema-admin.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `registration_sk_id` | `uuid` | wajib | — |  |
| `token` | `uuid` | wajib | `gen_random_uuid()` |  |
| `data` | `jsonb` | opsional | — |  |
| `status` | `text` | wajib | `'menunggu'` |  |
| `is_fill` | `boolean` | wajib | `false` |  |
| `filled_at` | `timestamp with time zone` | opsional | — |  |
| `family_id` | `uuid` | opsional | — |  |
| `activated_at` | `timestamp with time zone` | opsional | — |  |
| `activated_by` | `uuid` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `daftar_ulang_registration_sk_id_unique` (registration_sk_id)
- Unique `daftar_ulang_token_unique` (token)

## group_history

Deklarasi `src/db/schema-admin.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |
| `actor_id` | `uuid` | wajib | — |  |
| `group_id` | `uuid` | opsional | — |  |
| `type_id` | `uuid` | opsional | — |  |
| `profile_id` | `uuid` | opsional | — |  |
| `action` | `text` | wajib | — |  |
| `reason` | `text` | opsional | — |  |
| `before_state` | `jsonb` | opsional | — |  |
| `after_state` | `jsonb` | wajib | — |  |

- Index `group_history_group_time_idx` menggunakan btree (group_id, created_at)

## persembahan

Deklarasi `src/db/schema-admin.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |
| `periode` | `text` | wajib | — |  |
| `profile_id` | `uuid` | wajib | — |  |
| `virtual_account` | `text` | opsional | — |  |
| `jumlah_komitmen_persembahan` | `integer` | opsional | — |  |
| `status` | `text` | opsional | `'aktif'` |  |

- Unique index `persembahan_periode_profile_uq` menggunakan btree (periode, profile_id)

## auth_account

Deklarasi `src/db/schema-auth.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `email` | `text` | wajib | — |  |
| `name` | `text` | wajib | — |  |
| `phone` | `text` | opsional | — |  |
| `active` | `boolean` | wajib | `true` |  |
| `must_change_password` | `boolean` | wajib | `false` |  |
| `password_hash` | `text` | wajib | — |  |
| `roles` | `jsonb` | wajib | `'[]'::jsonb` |  |
| `profile_id` | `uuid` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `auth_account_email_unique` (email)
- Unique index `auth_account_profile_uq` menggunakan btree (profile_id)

## auth_session

Deklarasi `src/db/schema-auth.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `token_hash` | `text` | wajib | — |  |
| `account_id` | `uuid` | wajib | — |  |
| `expires_at` | `timestamp with time zone` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `auth_session_token_hash_unique` (token_hash)

## interview_schedule

Deklarasi `src/db/schema-auth.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `registration_sk_id` | `uuid` | wajib | — |  |
| `interviewer_id` | `uuid` | wajib | — |  |
| `interviewer_profile_id` | `uuid` | opsional | — |  |
| `scheduled_at` | `timestamp with time zone` | wajib | — |  |
| `mode` | `text` | wajib | `'onsite'` |  |
| `location` | `text` | opsional | — |  |
| `meeting_link` | `text` | opsional | — |  |
| `status` | `text` | wajib | `'terjadwal'` |  |
| `notes` | `text` | opsional | — |  |
| `recommendation` | `text` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Index `interview_interviewer_idx` menggunakan btree (interviewer_id, scheduled_at)

## login_limit

Deklarasi `src/db/schema-auth.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `email` | `text` | wajib | — | PK |
| `attempts` | `integer` | wajib | — |  |
| `reset_at` | `timestamp with time zone` | wajib | — |  |

## audit_log

Deklarasi `src/db/schema-core.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `actor_id` | `uuid` | opsional | — |  |
| `modul` | `text` | wajib | — |  |
| `action` | `text` | wajib | — |  |
| `entity` | `text` | opsional | — |  |
| `entity_id` | `text` | opsional | — |  |
| `detail` | `jsonb` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Index `audit_entity_idx` menggunakan btree (entity, entity_id)
- Index `audit_created_idx` menggunakan btree (created_at)

## notification

Deklarasi `src/db/schema-core.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | wajib | — |  |
| `modul` | `text` | wajib | — |  |
| `message` | `text` | wajib | — |  |
| `link` | `text` | opsional | — |  |
| `read_at` | `timestamp with time zone` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Index `notification_user_idx` menggunakan btree (user_id, read_at)

## profile_role

Deklarasi `src/db/schema-core.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `profile_id` | `uuid` | wajib | — | PK |
| `role_code` | `text` | wajib | — | PK |
| `granted_by` | `uuid` | opsional | — |  |
| `granted_at` | `timestamp with time zone` | wajib | `now()` |  |

- Primary key gabungan `profile_role_profile_id_role_code_pk` (profile_id, role_code)
- Index `profile_role_role_idx` menggunakan btree (role_code)

## role

Deklarasi `src/db/schema-core.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `code` | `text` | wajib | — | PK |
| `nama` | `text` | wajib | — |  |
| `kelompok` | `role_kelompok` | wajib | — |  |
| `modul` | `text` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

## sk_cabang

Deklarasi `src/db/schema-core.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `kode` | `text` | wajib | — |  |
| `nama` | `text` | wajib | — |  |
| `lokasi` | `text` | opsional | — |  |
| `is_active` | `boolean` | wajib | `true` |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |
| `updated_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `sk_cabang_kode_unique` (kode)

## form

Deklarasi `src/db/schema-forms.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `code` | `text` | wajib | — |  |
| `title` | `text` | wajib | — |  |
| `intro` | `text` | opsional | — |  |
| `active_version_id` | `uuid` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `form_code_unique` (code)

## form_answer

Deklarasi `src/db/schema-forms.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `response_id` | `uuid` | wajib | — |  |
| `question_id` | `uuid` | wajib | — |  |
| `key` | `text` | wajib | — |  |
| `value` | `jsonb` | opsional | — |  |

- Unique index `form_answer_uq` menggunakan btree (response_id, question_id)

## form_question

Deklarasi `src/db/schema-forms.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `version_id` | `uuid` | wajib | — |  |
| `section_id` | `uuid` | wajib | — |  |
| `key` | `text` | wajib | — |  |
| `label` | `text` | wajib | — |  |
| `type` | `text` | wajib | — |  |
| `help` | `text` | opsional | — |  |
| `options` | `jsonb` | opsional | — |  |
| `options_from` | `text` | opsional | — |  |
| `required` | `boolean` | wajib | `false` |  |
| `show_if` | `jsonb` | opsional | — |  |
| `sorting` | `integer` | wajib | `0` |  |
| `is_locked` | `boolean` | wajib | `false` |  |
| `core_column` | `text` | opsional | — |  |
| `is_active` | `boolean` | wajib | `true` |  |

- Unique index `form_question_key_uq` menggunakan btree (version_id, key)

## form_response

Deklarasi `src/db/schema-forms.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `form_code` | `text` | wajib | — |  |
| `version_id` | `uuid` | wajib | — |  |
| `subject_type` | `text` | wajib | — |  |
| `subject_id` | `uuid` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

## form_section

Deklarasi `src/db/schema-forms.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `version_id` | `uuid` | wajib | — |  |
| `title` | `text` | wajib | — |  |
| `description` | `text` | opsional | — |  |
| `sorting` | `integer` | wajib | `0` |  |

## form_version

Deklarasi `src/db/schema-forms.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `form_id` | `uuid` | wajib | — |  |
| `version` | `integer` | wajib | — |  |
| `is_published` | `boolean` | wajib | `false` |  |
| `note` | `text` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique index `form_version_uq` menggunakan btree (form_id, version)

## hr_allocation

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `request_id` | `uuid` | wajib | — |  |
| `entitlement_id` | `uuid` | wajib | — |  |
| `amount` | `numeric(6, 2)` | wajib | — |  |

- Unique `hr_allocation_uq` (request_id, entitlement_id)
- Check `hr_allocation_amount_ck` `"hr_allocation"."amount" > 0`

## hr_assignment

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `employee_id` | `uuid` | wajib | — |  |
| `department_id` | `text` | wajib | — |  |
| `effective_on` | `date` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `hr_assignment_uq` (employee_id, effective_on)

## hr_attachment

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `request_id` | `uuid` | wajib | — |  |
| `file_key` | `text` | wajib | — |  |
| `file_name` | `text` | wajib | — |  |
| `mime` | `text` | wajib | — |  |
| `size_bytes` | `integer` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `hr_attachment_request_id_unique` (request_id)
- Check `hr_attachment_size_ck` `"hr_attachment"."size_bytes" <= 5242880`

## hr_calendar_day

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `date` | `date` | wajib | — |  |
| `department_id` | `text` | opsional | — |  |
| `name` | `text` | wajib | — |  |
| `kind` | `text` | wajib | — |  |
| `source` | `text` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `hr_calendar_day_uq` (date, department_id) NULLS NOT DISTINCT
- Check `hr_calendar_day_kind_ck` `"hr_calendar_day"."kind" IN ('NATIONAL','FOUNDATION','COLLECTIVE')`

## hr_calendar_year

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `year` | `integer` | wajib | — | PK |
| `verified` | `boolean` | wajib | `false` |  |
| `version` | `integer` | wajib | `1` |  |

- Check `hr_calendar_year_ck` `"hr_calendar_year"."year" BETWEEN 2020 AND 2100`

## hr_correction_charge

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `request_id` | `uuid` | wajib | — | PK |
| `amount` | `numeric(7, 2)` | wajib | — |  |

- Check `hr_correction_charge_ck` `"hr_correction_charge"."amount" >= 0 AND "hr_correction_charge"."amount" <= 1`

## hr_decision

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `request_id` | `uuid` | wajib | — |  |
| `actor_id` | `uuid` | wajib | — |  |
| `action` | `text` | wajib | — |  |
| `note` | `text` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Index `hr_decision_request_idx` menggunakan btree (request_id)

## hr_department

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `text` | wajib | — | PK |
| `name` | `text` | wajib | — |  |
| `off_days` | `integer[]` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

## hr_employee

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `profile_id` | `uuid` | wajib | — |  |
| `code` | `text` | wajib | — |  |
| `starts_on` | `date` | wajib | — |  |
| `ends_on` | `date` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |
| `updated_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `hr_employee_profile_id_unique` (profile_id)
- Unique `hr_employee_code_unique` (code)
- Check `hr_employee_dates_ck` `"hr_employee"."ends_on" IS NULL OR "hr_employee"."ends_on" >= "hr_employee"."starts_on"`

## hr_entitlement

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `employee_id` | `uuid` | wajib | — |  |
| `year` | `integer` | wajib | — |  |
| `bucket` | `text` | wajib | — |  |
| `usable_until` | `date` | wajib | — |  |

- Unique `hr_entitlement_uq` (employee_id, year, bucket)
- Check `hr_entitlement_bucket_ck` `"hr_entitlement"."bucket" IN ('FREE','MANDATORY')`

## hr_evaluation

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `employee_id` | `uuid` | wajib | — |  |
| `evaluator_id` | `uuid` | opsional | — |  |
| `periode` | `text` | wajib | — |  |
| `nilai_akhir` | `numeric(5, 2)` | opsional | — |  |
| `status` | `text` | wajib | `'draft'` |  |
| `catatan` | `text` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |
| `updated_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `hr_evaluation_uq` (employee_id, periode)
- Check `hr_evaluation_periode_ck` `"hr_evaluation"."periode" ~ '^[0-9]{4}-S[12]$'`
- Check `hr_evaluation_status_ck` `"hr_evaluation"."status" IN ('draft','diajukan','final')`

## hr_evaluation_item

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `evaluation_id` | `uuid` | wajib | — |  |
| `objective` | `text` | wajib | — |  |
| `bobot` | `numeric(5, 2)` | wajib | — |  |
| `rating` | `numeric(4, 2)` | opsional | — |  |
| `catatan` | `text` | opsional | — |  |
| `sorting` | `integer` | wajib | `0` |  |

- Index `hr_evaluation_item_eval_idx` menggunakan btree (evaluation_id)

## hr_leave_ledger

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `entitlement_id` | `uuid` | wajib | — |  |
| `request_id` | `uuid` | opsional | — |  |
| `event` | `text` | wajib | — |  |
| `available_delta` | `numeric(7, 2)` | wajib | `'0'` |  |
| `reserved_delta` | `numeric(7, 2)` | wajib | `'0'` |  |
| `used_delta` | `numeric(7, 2)` | wajib | `'0'` |  |
| `expired_delta` | `numeric(7, 2)` | wajib | `'0'` |  |
| `reason` | `text` | wajib | — |  |
| `actor_id` | `uuid` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique index `hr_ledger_uq` menggunakan btree (request_id, entitlement_id, event) WHERE "hr_leave_ledger"."event" NOT IN ('CORRECTION_CHARGE','CORRECTION_REFUND','CORRECTION_SETTLE')
- Index `hr_ledger_entitlement_idx` menggunakan btree (entitlement_id)

## hr_leave_type

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `text` | wajib | — | PK |
| `name` | `text` | wajib | — |  |
| `category` | `text` | wajib | — |  |
| `active` | `boolean` | wajib | `false` |  |
| `deduction` | `text` | wajib | `'NONE'` |  |
| `counting` | `text` | wajib | `'WORKING'` |  |
| `max_days` | `numeric(6, 2)` | wajib | `'30'` |  |
| `proof_after` | `numeric(6, 2)` | wajib | `'0'` |  |
| `backdate_days` | `integer` | wajib | `0` |  |
| `half_day` | `boolean` | wajib | `false` |  |
| `two_hours` | `boolean` | wajib | `false` |  |
| `four_hours` | `boolean` | wajib | `false` |  |
| `full_day` | `boolean` | wajib | `true` |  |
| `version` | `integer` | wajib | `1` |  |

- Check `hr_leave_type_cat_ck` `"hr_leave_type"."category" IN ('CUTI','SAKIT','IZIN')`
- Check `hr_leave_type_ded_ck` `"hr_leave_type"."deduction" IN ('FREE','NONE')`
- Check `hr_leave_type_cnt_ck` `"hr_leave_type"."counting" IN ('WORKING','CALENDAR')`
- Check `hr_leave_type_duration_ck` `NOT "hr_leave_type"."active" OR "hr_leave_type"."half_day" OR "hr_leave_type"."two_hours" OR "hr_leave_type"."four_hours" OR "hr_leave_type"."full_day"`
- Check `hr_leave_type_max_ck` `"hr_leave_type"."max_days" > 0 AND "hr_leave_type"."backdate_days" >= 0`

## hr_mandatory_batch

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `department_id` | `text` | wajib | — |  |
| `year` | `integer` | wajib | — |  |
| `dates` | `date[]` | wajib | — |  |
| `actor_id` | `uuid` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

## hr_policy

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `department_id` | `text` | wajib | — |  |
| `year` | `integer` | wajib | — |  |
| `free_quota` | `numeric(6, 2)` | wajib | — |  |
| `mandatory_quota` | `numeric(6, 2)` | wajib | — |  |
| `expiry_date` | `date` | wajib | — |  |
| `version` | `integer` | wajib | `1` |  |

- Unique `hr_policy_uq` (department_id, year)
- Check `hr_policy_quota_ck` `"hr_policy"."free_quota" >= 0 AND "hr_policy"."mandatory_quota" >= 0`
- Check `hr_policy_expiry_ck` `"hr_policy"."expiry_date" >= make_date("hr_policy"."year", 12, 31)`

## hr_reporting_line

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `employee_id` | `uuid` | wajib | — | PK |
| `manager_id` | `uuid` | wajib | — |  |
| `updated_at` | `timestamp with time zone` | wajib | `now()` |  |

- Check `hr_reporting_self_ck` `"hr_reporting_line"."employee_id" <> "hr_reporting_line"."manager_id"`

## hr_request

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `employee_id` | `uuid` | wajib | — |  |
| `type_id` | `text` | wajib | — |  |
| `start_date` | `date` | wajib | — |  |
| `end_date` | `date` | wajib | — |  |
| `fraction` | `numeric(3, 2)` | wajib | — |  |
| `segment` | `text` | wajib | — |  |
| `reason` | `text` | wajib | — |  |
| `status` | `text` | wajib | — |  |
| `source` | `text` | wajib | `'PERSONAL'` |  |
| `assigned_approver` | `uuid` | opsional | — |  |
| `snapshot` | `jsonb` | wajib | — |  |
| `version` | `integer` | wajib | `1` |  |
| `idempotency_key` | `uuid` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |
| `updated_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `hr_request_idempotency_key_unique` (idempotency_key)
- Index `hr_request_employee_status_idx` menggunakan btree (employee_id, status)
- Index `hr_request_approver_idx` menggunakan btree (assigned_approver, status)
- Check `hr_request_dates_ck` `"hr_request"."end_date" >= "hr_request"."start_date"`
- Check `hr_request_fraction_ck` `"hr_request"."fraction" IN (0.25, 0.5, 1)`
- Check `hr_request_segment_ck` `"hr_request"."segment" IN ('FULL','AM','PM','H2','H4')`
- Check `hr_request_hours_ck` `CASE "hr_request"."segment" WHEN 'H2' THEN "hr_request"."start_date" = "hr_request"."end_date" AND "hr_request"."fraction" = 0.25 WHEN 'H4' THEN "hr_request"."start_date" = "hr_request"."end_date" AND "hr_request"."fraction" = 0.5 ELSE "hr_request"."fraction" IN (0.5, 1) END`
- Check `hr_request_status_ck` `"hr_request"."status" IN ('PENDING','APPROVED','REJECTED','WITHDRAWN','CANCEL_REQUESTED','CANCELLED')`
- Check `hr_request_source_ck` `"hr_request"."source" IN ('PERSONAL','MANDATORY')`

## hr_request_correction

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `request_id` | `uuid` | wajib | — |  |
| `request_version` | `integer` | wajib | — |  |
| `actor_id` | `uuid` | wajib | — |  |
| `reason` | `text` | wajib | — |  |
| `previous_type_id` | `text` | wajib | — |  |
| `previous_type_name` | `text` | wajib | — |  |
| `previous_segment` | `text` | wajib | — |  |
| `previous_deduction` | `numeric(7, 2)` | wajib | — |  |
| `next_type_id` | `text` | wajib | — |  |
| `next_type_name` | `text` | wajib | — |  |
| `next_segment` | `text` | wajib | — |  |
| `next_deduction` | `numeric(7, 2)` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique `hr_correction_version_uq` (request_id, request_version)
- Check `hr_correction_reason_ck` `btrim("hr_request_correction"."reason") <> ''`
- Check `hr_correction_previous_ck` `("hr_request_correction"."previous_segment" IN ('H2','H4') AND "hr_request_correction"."previous_deduction" = 0) OR ("hr_request_correction"."previous_segment" IN ('AM','PM') AND "hr_request_correction"."previous_deduction" = 0.5) OR ("hr_request_correction"."previous_segment" = 'FULL' AND "hr_request_correction"."previous_deduction" = 1)`
- Check `hr_correction_next_ck` `("hr_request_correction"."next_segment" IN ('AM','PM') AND "hr_request_correction"."next_deduction" = 0.5) OR ("hr_request_correction"."next_segment" = 'FULL' AND "hr_request_correction"."next_deduction" = 1)`

## hr_request_day

Deklarasi `src/db/schema-hr.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `request_id` | `uuid` | wajib | — |  |
| `employee_id` | `uuid` | wajib | — |  |
| `date` | `date` | wajib | — |  |
| `fraction` | `numeric(3, 2)` | wajib | — |  |
| `department_id` | `text` | wajib | — |  |

- Unique `hr_request_day_uq` (request_id, date)
- Index `hr_request_day_report_idx` menggunakan btree (date, department_id)
- Check `hr_request_day_fraction_ck` `"hr_request_day"."fraction" > 0 AND "hr_request_day"."fraction" <= 1`

## absensi

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `sesi_id` | `uuid` | wajib | — |  |
| `profile_id` | `uuid` | wajib | — |  |
| `nama_peserta` | `text` | wajib | — |  |
| `source_profile_group_id` | `uuid` | opsional | — |  |
| `participant_kind` | `text` | opsional | — |  |
| `family_id` | `uuid` | opsional | — |  |
| `is_masuk` | `boolean` | opsional | — |  |
| `catatan` | `text` | opsional | — |  |
| `alasan_id` | `uuid` | opsional | — |  |
| `alasan_label` | `text` | opsional | — |  |
| `dicatat_oleh_profile_id` | `uuid` | opsional | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |
| `updated_at` | `timestamp with time zone` | wajib | `now()` |  |
| `version` | `integer` | wajib | `0` |  |

- Unique index `absensi_sesi_peserta_uq` menggunakan btree (sesi_id, profile_id)
- Check `absensi_participant_kind_ok` `"absensi"."participant_kind" IN ('member', 'child', 'teacher', 'companion', 'officer')`
- Check `absensi_keterangan_ok` `("absensi"."is_masuk" IS TRUE OR "absensi"."catatan" IS NULL)
    AND ("absensi"."is_masuk" IS FALSE OR "absensi"."alasan_id" IS NULL)
    AND (("absensi"."alasan_id" IS NULL) = ("absensi"."alasan_label" IS NULL))`

## absensi_alasan

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `label` | `text` | wajib | — |  |
| `urutan` | `integer` | wajib | `0` |  |
| `aktif` | `boolean` | wajib | `true` |  |

- Unique index `absensi_alasan_label_uq` menggunakan btree (lower(trim("label")))

## absensi_calon_sk

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `jadwal_id` | `uuid` | wajib | — |  |
| `registration_sk_id` | `uuid` | wajib | — |  |
| `hadir_ayah` | `boolean` | opsional | `false` |  |
| `hadir_ibu` | `boolean` | opsional | `false` |  |
| `catatan` | `text` | opsional | — |  |
| `dicatat_oleh` | `uuid` | opsional | — |  |

## absensi_family_link

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `sesi_id` | `uuid` | wajib | — | PK |
| `child_profile_id` | `uuid` | wajib | — | PK |
| `companion_profile_id` | `uuid` | wajib | — | PK |
| `family_id` | `uuid` | wajib | — |  |
| `family_role` | `text` | wajib | — |  |

- Primary key gabungan `absensi_family_link_pk` (sesi_id, child_profile_id, companion_profile_id)
- Check `absensi_family_distinct_ok` `"absensi_family_link"."child_profile_id" <> "absensi_family_link"."companion_profile_id"`
- Check `absensi_family_role_ok` `length(trim("absensi_family_link"."family_role")) > 0`

## absensi_guest

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `sesi_id` | `uuid` | wajib | — | PK |
| `child_profile_id` | `uuid` | wajib | — | PK |
| `nama` | `text` | wajib | — |  |
| `version` | `integer` | wajib | `0` |  |

- Primary key gabungan `absensi_guest_pk` (sesi_id, child_profile_id)
- Check `absensi_guest_name_ok` `length(trim("absensi_guest"."nama")) BETWEEN 1 AND 160`
- Check `absensi_guest_version_ok` `"absensi_guest"."version" >= 0`

## absensi_sesi

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `group_id` | `uuid` | wajib | — |  |
| `tanggal_wib` | `date` | wajib | — |  |
| `sesi_ke_hari_ini` | `integer` | wajib | — |  |
| `policy_snapshot` | `jsonb` | opsional | — |  |
| `meeting_id` | `uuid` | opsional | — |  |
| `cancelled_at` | `timestamp with time zone` | opsional | — |  |
| `cancelled_by` | `uuid` | opsional | — |  |
| `cancel_reason` | `text` | opsional | — |  |
| `dihitung` | `boolean` | wajib | — |  |
| `nama` | `text` | opsional | — |  |
| `dibuat_oleh_profile_id` | `uuid` | wajib | — |  |
| `created_at` | `timestamp with time zone` | wajib | `now()` |  |

- Unique index `absensi_sesi_meeting_group_uq` menggunakan btree (meeting_id, group_id)
- Unique index `absensi_sesi_group_day_seq` menggunakan btree (group_id, tanggal_wib, sesi_ke_hari_ini)
- Check `absensi_sesi_cancellation_ok` `("absensi_sesi"."cancelled_at" IS NULL AND "absensi_sesi"."cancelled_by" IS NULL AND "absensi_sesi"."cancel_reason" IS NULL)
    OR ("absensi_sesi"."cancelled_at" IS NOT NULL AND "absensi_sesi"."cancelled_by" IS NOT NULL AND "absensi_sesi"."cancel_reason" IS NOT NULL AND length(trim("absensi_sesi"."cancel_reason")) BETWEEN 1 AND 500)`
- Check `absensi_sesi_seq_ok` `"absensi_sesi"."sesi_ke_hari_ini" > 0`
- Check `absensi_sesi_nama_ok` `"absensi_sesi"."dihitung" OR coalesce(length(trim("absensi_sesi"."nama")), 0) > 0`

## bor_class

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `nama` | `text` | wajib | — |  |
| `is_active` | `boolean` | wajib | `true` |  |
| `created_by` | `uuid` | wajib | — |  |

- Check `bor_class_name_ok` `length(trim("bor_class"."nama")) BETWEEN 1 AND 200`

## bor_class_member

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `class_id` | `uuid` | wajib | — | PK |
| `profile_group_id` | `uuid` | wajib | — | PK |

- Primary key gabungan `bor_class_member_class_id_profile_group_id_pk` (class_id, profile_group_id)
- Index `bor_class_member_assignment_idx` menggunakan btree (profile_group_id)

## bor_class_officer

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `class_id` | `uuid` | wajib | — | PK |
| `profile_id` | `uuid` | wajib | — | PK |

- Primary key gabungan `bor_class_officer_class_id_profile_id_pk` (class_id, profile_id)
- Index `bor_class_officer_profile_idx` menggunakan btree (profile_id)

## event

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `event_name` | `text` | opsional | — |  |
| `semester` | `text` | opsional | — |  |
| `event_ke_berapa` | `integer` | opsional | — |  |
| `event_date` | `timestamp` | opsional | — |  |
| `is_event_gabungan` | `boolean` | opsional | — |  |
| `event_type_id` | `uuid` | opsional | — |  |

## event_group

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `group_id` | `uuid` | opsional | — |  |
| `event_id` | `uuid` | opsional | — |  |

## event_type

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `event_type_name` | `text` | opsional | — |  |

## family

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `family_name` | `text` | opsional | — |  |
| `family_address` | `text` | opsional | — |  |
| `marriage_date` | `date` | opsional | — |  |

## group

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `group_name` | `text` | opsional | — |  |
| `group_description` | `text` | opsional | — |  |
| `group_type_id` | `uuid` | opsional | — |  |
| `foto_group` | `text` | opsional | — |  |
| `info_group` | `text` | opsional | — |  |
| `ketua_group` | `text` | opsional | — |  |
| `group_sorting` | `integer` | opsional | — |  |
| `jumlah_pertemuan` | `integer` | opsional | — |  |
| `is_active` | `boolean` | opsional | — |  |
| `active_ktb` | `boolean` | opsional | — |  |

- Unique index `group_ktb_state_uq` menggunakan btree (id, active_ktb)

## group_type

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `is_active` | `boolean` | wajib | `true` |  |
| `group_type_name` | `text` | opsional | — |  |
| `group_type_parent_id` | `uuid` | opsional | — |  |
| `is_parent` | `boolean` | opsional | — |  |
| `group_type_sorting` | `integer` | opsional | — |  |

## group_type_attendance_policy

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `type_id` | `uuid` | wajib | — | PK |
| `include_officers` | `boolean` | wajib | — |  |
| `split_officers` | `boolean` | wajib | — |  |
| `track_companions` | `boolean` | wajib | — |  |
| `child_class` | `boolean` | wajib | — |  |
| `version` | `integer` | wajib | — |  |

- Check `group_policy_version_ok` `"group_type_attendance_policy"."version" >= 1`
- Check `group_policy_officers_ok` `NOT "group_type_attendance_policy"."split_officers" OR "group_type_attendance_policy"."include_officers"`
- Check `group_policy_companions_ok` `NOT "group_type_attendance_policy"."track_companions" OR "group_type_attendance_policy"."child_class"`

## jadwal_calon_sk

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `judul` | `text` | wajib | — |  |
| `tanggal` | `timestamp` | wajib | — |  |
| `lokasi` | `text` | opsional | — |  |
| `keterangan` | `text` | opsional | — |  |

## message_log

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `registration_sk_id` | `uuid` | opsional | — |  |
| `penerima` | `text` | opsional | — |  |
| `channel` | `text` | opsional | — |  |
| `link` | `text` | opsional | — |  |
| `status` | `text` | opsional | — |  |

## profile

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `foto_profile` | `text` | opsional | — |  |
| `full_name` | `text` | opsional | — |  |
| `counter` | `integer` | opsional | — |  |
| `member_code` | `integer` | opsional | — |  |
| `va_account` | `text` | opsional | — |  |
| `first_name` | `text` | opsional | — |  |
| `last_name` | `text` | opsional | — |  |
| `gender` | `text` | opsional | — |  |
| `birthday` | `date` | opsional | — |  |
| `agama` | `text` | opsional | — |  |
| `profile_hp` | `text` | opsional | — |  |
| `profile_email` | `text` | opsional | — |  |
| `alamat_rumah` | `text` | opsional | — |  |
| `relationship_status` | `text` | opsional | — |  |
| `gereja` | `text` | opsional | — |  |
| `pelayanan` | `text` | opsional | — |  |
| `alat_musik` | `text` | opsional | — |  |
| `lap_janji_iman` | `text` | opsional | — |  |
| `user_id` | `uuid` | opsional | — |  |
| `is_member` | `boolean` | opsional | — |  |
| `is_konseling` | `boolean` | opsional | — |  |
| `is_role_admin` | `boolean` | opsional | — |  |
| `is_role_interviewer` | `boolean` | opsional | — |  |
| `is_role_konselor` | `boolean` | opsional | — |  |
| `is_role_konselor_admin` | `boolean` | opsional | — |  |
| `is_role_child` | `boolean` | opsional | — |  |
| `is_role_super_admin` | `boolean` | opsional | — |  |
| `is_role_atasan1` | `boolean` | opsional | — |  |
| `is_role_atasan2` | `boolean` | opsional | — |  |
| `is_role_karyawan` | `boolean` | opsional | — |  |
| `is_role_hrd` | `boolean` | opsional | — |  |
| `is_role_finance` | `boolean` | opsional | — |  |
| `is_janji_iman` | `boolean` | opsional | — |  |
| `is_re_reg` | `boolean` | opsional | — |  |
| `is_maintenance` | `boolean` | opsional | — |  |

## profile_family

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `profile_id` | `uuid` | opsional | — |  |
| `family_id` | `uuid` | opsional | — |  |
| `family_role_name` | `text` | opsional | — |  |

- Unique index `profile_family_uq` menggunakan btree (profile_id, family_id)
- Index `profile_family_family_idx` menggunakan btree (family_id)

## profile_group

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `profile_id` | `uuid` | opsional | — |  |
| `group_id` | `uuid` | opsional | — |  |
| `group_active_ktb` | `boolean` | wajib | `false` |  |
| `active_ktb_profile_id` | `uuid` | opsional | — |  |
| `auto_companion` | `boolean` | wajib | `false` |  |
| `is_pendamping` | `boolean` | opsional | — |  |
| `is_anggota` | `boolean` | opsional | — |  |
| `is_pengurus` | `boolean` | opsional | — |  |
| `status` | `text` | wajib | — |  |

- Unique `profile_group_active_ktb_uq` (active_ktb_profile_id)
- Unique index `profile_group_uq` menggunakan btree (profile_id, group_id)
- Index `profile_group_group_idx` menggunakan btree (group_id)
- Check `profile_group_status_ok` `"profile_group"."status" IN ('Aktif', 'Cuti', 'Lulus', 'Nonaktif')`
- Check `profile_group_auto_companion_ok` `NOT "profile_group"."auto_companion" OR "profile_group"."is_pendamping" IS TRUE`

## registration_sk

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `visi_misi_id` | `uuid` | opsional | — |  |
| `spouse` | `text` | opsional | — |  |
| `pilih_sk` | `text` | opsional | — |  |
| `periode` | `text` | opsional | — |  |
| `payment` | `text` | opsional | — |  |
| `visi_misi` | `text` | opsional | — |  |
| `payment_proof` | `text` | opsional | — |  |
| `full_name_husband` | `text` | opsional | — |  |
| `hp_husband` | `text` | opsional | — |  |
| `full_name_wife` | `text` | opsional | — |  |
| `hp_wife` | `text` | opsional | — |  |
| `marriage_date` | `date` | opsional | — |  |
| `address` | `text` | opsional | — |  |
| `address2` | `text` | opsional | — |  |
| `husband_address_work_daily_activities` | `text` | opsional | — |  |
| `wife_address_work_daily_activities` | `text` | opsional | — |  |
| `fill_form_is` | `text` | opsional | — |  |
| `know_sk_from` | `text` | opsional | — |  |
| `hopes` | `text` | opsional | — |  |
| `difficulties_challenges` | `text` | opsional | — |  |
| `notes` | `text` | opsional | — |  |
| `status` | `text` | opsional | `'diajukan'` |  |
| `is_member` | `boolean` | opsional | — |  |

## registration_sk_children

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `registration_sk_id` | `uuid` | opsional | — |  |
| `no_child` | `integer` | opsional | — |  |
| `full_name_child` | `text` | opsional | — |  |
| `birthday` | `date` | opsional | — |  |
| `gender` | `text` | opsional | — |  |
| `is_register` | `boolean` | opsional | `false` |  |

## registration_sk_interviewer

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `registration_sk_id` | `uuid` | opsional | — |  |
| `profile_id` | `uuid` | opsional | — |  |
| `event_date` | `timestamp` | opsional | — |  |
| `lokasi` | `text` | opsional | — |  |
| `status` | `text` | opsional | `'dijadwalkan'` |  |

## registration_sk_parents

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `registration_sk_id` | `uuid` | opsional | — |  |
| `parents_role` | `text` | opsional | — |  |
| `full_name_parents` | `text` | opsional | — |  |
| `hp_parents` | `text` | opsional | — |  |
| `email_parents` | `text` | opsional | — |  |
| `birthday_parents` | `date` | opsional | — |  |
| `answers` | `jsonb` | opsional | — |  |
| `token` | `uuid` | wajib | `gen_random_uuid()` |  |
| `is_fill` | `boolean` | opsional | `false` |  |

- Unique `registration_sk_parents_token_unique` (token)

## registration_sk_reference

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `registration_sk_id` | `uuid` | opsional | — |  |
| `no_reference` | `integer` | opsional | — |  |
| `full_name_reference` | `text` | opsional | — |  |
| `hp_reference` | `text` | opsional | — |  |
| `email_reference` | `text` | opsional | — |  |
| `relationship_reference` | `text` | opsional | — |  |
| `answers` | `jsonb` | opsional | — |  |
| `token` | `uuid` | wajib | `gen_random_uuid()` |  |
| `is_fill` | `boolean` | opsional | `false` |  |

- Unique `registration_sk_reference_token_unique` (token)

## setting

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `category` | `text` | wajib | — |  |
| `label` | `text` | wajib | — |  |
| `value` | `text` | opsional | — |  |
| `extra` | `jsonb` | opsional | — |  |
| `sorting` | `integer` | opsional | `0` |  |
| `is_active` | `boolean` | wajib | `true` |  |

- Index `setting_category_idx` menggunakan btree (category)

## sk_meeting

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `kind` | `text` | wajib | — |  |
| `bor_class_id` | `uuid` | opsional | — |  |
| `title` | `text` | wajib | — |  |
| `meeting_date` | `date` | wajib | — |  |
| `counted` | `boolean` | wajib | — |  |
| `opens_at` | `timestamp with time zone` | opsional | — |  |
| `closes_at` | `timestamp with time zone` | opsional | — |  |
| `qr_token` | `text` | opsional | — |  |
| `created_by` | `uuid` | wajib | — |  |
| `cancelled_at` | `timestamp with time zone` | opsional | — |  |
| `cancelled_by` | `uuid` | opsional | — |  |
| `cancel_reason` | `text` | opsional | — |  |

- Unique `sk_meeting_qr_token_uq` (qr_token)
- Index `sk_meeting_date_idx` menggunakan btree (meeting_date)
- Index `sk_meeting_bor_class_idx` menggunakan btree (bor_class_id)
- Check `sk_meeting_title_ok` `length(trim("sk_meeting"."title")) BETWEEN 1 AND 200`
- Check `sk_meeting_kind_ok` `("sk_meeting"."kind"='bor' AND "sk_meeting"."bor_class_id" IS NOT NULL AND "sk_meeting"."opens_at" IS NULL AND "sk_meeting"."closes_at" IS NULL AND "sk_meeting"."qr_token" IS NULL)
    OR ("sk_meeting"."kind"='qr' AND "sk_meeting"."bor_class_id" IS NULL AND "sk_meeting"."opens_at" IS NOT NULL AND "sk_meeting"."closes_at" IS NOT NULL
      AND "sk_meeting"."opens_at"<"sk_meeting"."closes_at" AND "sk_meeting"."qr_token" IS NOT NULL AND length(trim("sk_meeting"."qr_token"))>0)`
- Check `sk_meeting_cancellation_ok` `("sk_meeting"."cancelled_at" IS NULL AND "sk_meeting"."cancelled_by" IS NULL AND "sk_meeting"."cancel_reason" IS NULL)
    OR ("sk_meeting"."cancelled_at" IS NOT NULL AND "sk_meeting"."cancelled_by" IS NOT NULL AND "sk_meeting"."cancel_reason" IS NOT NULL AND length(trim("sk_meeting"."cancel_reason")) BETWEEN 1 AND 500)`

## sk_wa_template

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `action_key` | `text` | wajib | — | PK |
| `body` | `text` | wajib | — |  |

## user

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `email` | `text` | opsional | — |  |
| `password` | `text` | opsional | — |  |
| `firebase_id` | `text` | opsional | — |  |
| `fcm_token` | `text` | opsional | — |  |
| `email_verified` | `boolean` | opsional | — |  |

- Unique `user_email_unique` (email)

## visi_misi

Deklarasi `src/db/schema.ts`.

| Kolom | Tipe PostgreSQL | Nilai | Default | Kunci |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | wajib | `gen_random_uuid()` | PK |
| `created_at` | `timestamp` | wajib | `now()` |  |
| `alamat_lengkap` | `text` | wajib | — |  |
| `nama_ayah` | `text` | wajib | — |  |
| `wa_ayah` | `text` | wajib | — |  |
| `email_ayah` | `text` | wajib | — |  |
| `tgl_lahir_ayah` | `date` | opsional | — |  |
| `nama_ibu` | `text` | wajib | — |  |
| `wa_ibu` | `text` | wajib | — |  |
| `email_ibu` | `text` | wajib | — |  |
| `tgl_lahir_ibu` | `date` | opsional | — |  |
| `tgl_anniversary` | `date` | opsional | — |  |
| `pilih_sk_id` | `uuid` | opsional | — |  |
| `nama_anak` | `text` | wajib | — |  |
| `tgl_lahir_anak` | `date` | wajib | — |  |
| `kelas_anak` | `text` | opsional | — |  |
| `sekolah_anak` | `text` | opsional | — |  |
| `nama_kakak1` | `text` | opsional | — |  |
| `tgl_lahir_kakak1` | `date` | opsional | — |  |
| `kelas_kakak1` | `text` | opsional | — |  |
| `sekolah_kakak1` | `text` | opsional | — |  |
| `nama_kakak2` | `text` | opsional | — |  |
| `tgl_lahir_kakak2` | `date` | opsional | — |  |
| `kelas_kakak2` | `text` | opsional | — |  |
| `sekolah_kakak2` | `text` | opsional | — |  |
| `jadwal_visi_misi_id` | `uuid` | opsional | — |  |
| `riwayat_visi_misi_bpe` | `text` | opsional | — |  |
| `alasan` | `text` | wajib | — |  |
| `pertanyaan` | `text` | opsional | — |  |
| `anggota_jemaat` | `text` | opsional | — |  |
| `beribadah_di` | `text` | opsional | — |  |
| `status` | `text` | wajib | `'baru'` |  |
| `registration_sk_id` | `uuid` | opsional | — |  |
| `family_id` | `uuid` | opsional | — |  |
| `owner_profile_id` | `uuid` | opsional | — |  |
| `period_id` | `uuid` | opsional | — |  |

- Unique index `visi_misi_family_period_uq` menggunakan btree (family_id, period_id)
- Check `visi_misi_member_context` `num_nonnulls("visi_misi"."family_id", "visi_misi"."owner_profile_id", "visi_misi"."period_id") IN (0,3)`
