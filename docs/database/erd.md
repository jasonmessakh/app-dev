# ERD per berkas skema

Setiap diagram memuat FK keluar dari tabel pada berkas tersebut. Entitas lintas berkas muncul kembali sebagai induk. Ujung di sisi induk mengikuti nullability FK. Ujung di sisi anak mengikuti PK atau keunikan FK. Garis putus-putus menghubungkan entitas yang kuncinya terpisah. Untuk PK yang memuat FK, garis penuh menunjukkan hubungan pengidentifikasi.

## schema-admin.ts

5 tabel dalam berkas ini, 10 FK keluar. Daftar tabel: `attendance_record`, `attendance_session`, `daftar_ulang`, `group_history`, `persembahan`.

```mermaid
erDiagram
    direction TB
    attendance_session ||..o{ attendance_record : "session_id"
    registration_sk ||..o{ attendance_record : "registration_sk_id"
    auth_account |o..o{ attendance_record : "recorded_by"
    registration_sk ||..o| daftar_ulang : "registration_sk_id"
    auth_account |o..o{ daftar_ulang : "activated_by"
```

```mermaid
erDiagram
    direction TB
    auth_account ||..o{ group_history : "actor_id"
    group |o..o{ group_history : "group_id"
    group_type |o..o{ group_history : "type_id"
    profile |o..o{ group_history : "profile_id"
```

```mermaid
erDiagram
    direction TB
    profile ||..o{ persembahan : "profile_id"
```

## schema-auth.ts

4 tabel dalam berkas ini, 5 FK keluar. Daftar tabel: `auth_account`, `auth_session`, `interview_schedule`, `login_limit`.

```mermaid
erDiagram
    direction TB
    profile |o..o| auth_account : "profile_id"
    auth_account ||..o{ auth_session : "account_id"
    registration_sk ||..o{ interview_schedule : "registration_sk_id"
    auth_account ||..o{ interview_schedule : "interviewer_id"
    profile |o..o{ interview_schedule : "interviewer_profile_id"
```

Tabel tanpa garis pada diagram ini: `login_limit`.

## schema-core.ts

5 tabel dalam berkas ini, 4 FK keluar. Daftar tabel: `audit_log`, `notification`, `profile_role`, `role`, `sk_cabang`.

```mermaid
erDiagram
    direction TB
    user ||..o{ notification : "user_id"
    profile ||--o{ profile_role : "profile_id"
    role ||--o{ profile_role : "role_code"
    profile |o..o{ profile_role : "granted_by"
```

Tabel tanpa garis pada diagram ini: `audit_log`, `sk_cabang`.

## schema-forms.ts

6 tabel dalam berkas ini, 7 FK keluar. Daftar tabel: `form`, `form_answer`, `form_question`, `form_response`, `form_section`, `form_version`.

```mermaid
erDiagram
    direction TB
    form_response ||..o{ form_answer : "response_id"
    form_question ||..o{ form_answer : "question_id"
    form_version ||..o{ form_question : "version_id"
    form_section ||..o{ form_question : "section_id"
    form_version ||..o{ form_response : "version_id"
    form_version ||..o{ form_section : "version_id"
```

```mermaid
erDiagram
    direction TB
    form ||..o{ form_version : "form_id"
```

## schema-hr.ts

20 tabel dalam berkas ini, 32 FK keluar. Daftar tabel: `hr_allocation`, `hr_assignment`, `hr_attachment`, `hr_calendar_day`, `hr_calendar_year`, `hr_correction_charge`, `hr_decision`, `hr_department`, `hr_employee`, `hr_entitlement`, `hr_evaluation`, `hr_evaluation_item`, `hr_leave_ledger`, `hr_leave_type`, `hr_mandatory_batch`, `hr_policy`, `hr_reporting_line`, `hr_request`, `hr_request_correction`, `hr_request_day`.

```mermaid
erDiagram
    direction TB
    hr_request ||..o{ hr_allocation : "request_id"
    hr_entitlement ||..o{ hr_allocation : "entitlement_id"
```

```mermaid
erDiagram
    direction TB
    hr_employee ||..o{ hr_assignment : "employee_id"
    hr_department ||..o{ hr_assignment : "department_id"
    hr_request ||..o| hr_attachment : "request_id"
```

```mermaid
erDiagram
    direction TB
    hr_department |o..o{ hr_calendar_day : "department_id"
    hr_request ||--o| hr_correction_charge : "request_id"
```

```mermaid
erDiagram
    direction TB
    hr_request ||..o{ hr_decision : "request_id"
    profile ||..o{ hr_decision : "actor_id"
    profile ||..o| hr_employee : "profile_id"
    hr_employee ||..o{ hr_entitlement : "employee_id"
```

```mermaid
erDiagram
    direction TB
    hr_employee ||..o{ hr_evaluation : "employee_id"
    hr_employee |o..o{ hr_evaluation : "evaluator_id"
    hr_evaluation ||..o{ hr_evaluation_item : "evaluation_id"
```

```mermaid
erDiagram
    direction TB
    hr_entitlement ||..o{ hr_leave_ledger : "entitlement_id"
    hr_request |o..o{ hr_leave_ledger : "request_id"
    profile |o..o{ hr_leave_ledger : "actor_id"
```

```mermaid
erDiagram
    direction TB
    hr_department ||..o{ hr_mandatory_batch : "department_id"
    profile ||..o{ hr_mandatory_batch : "actor_id"
    hr_department ||..o{ hr_policy : "department_id"
```

```mermaid
erDiagram
    direction TB
    hr_employee ||--o| hr_reporting_line : "employee_id"
    hr_employee ||..o{ hr_reporting_line : "manager_id"
    hr_employee ||..o{ hr_request : "employee_id"
    hr_leave_type ||..o{ hr_request : "type_id"
    hr_employee |o..o{ hr_request : "assigned_approver"
```

```mermaid
erDiagram
    direction TB
    hr_request ||..o{ hr_request_correction : "request_id"
    profile ||..o{ hr_request_correction : "actor_id"
    hr_leave_type ||..o{ hr_request_correction : "previous_type_id"
    hr_leave_type ||..o{ hr_request_correction : "next_type_id"
```

```mermaid
erDiagram
    direction TB
    hr_request ||..o{ hr_request_day : "request_id"
    hr_employee ||..o{ hr_request_day : "employee_id"
    hr_department ||..o{ hr_request_day : "department_id"
```

Tabel tanpa garis pada diagram ini: `hr_calendar_year`.

## schema.ts

31 tabel dalam berkas ini, 48 FK keluar. Daftar tabel: `absensi`, `absensi_alasan`, `absensi_calon_sk`, `absensi_family_link`, `absensi_guest`, `absensi_sesi`, `bor_class`, `bor_class_member`, `bor_class_officer`, `event`, `event_group`, `event_type`, `family`, `group`, `group_type`, `group_type_attendance_policy`, `jadwal_calon_sk`, `message_log`, `profile`, `profile_family`, `profile_group`, `registration_sk`, `registration_sk_children`, `registration_sk_interviewer`, `registration_sk_parents`, `registration_sk_reference`, `setting`, `sk_meeting`, `sk_wa_template`, `user`, `visi_misi`.

```mermaid
erDiagram
    direction TB
    absensi_sesi ||..o{ absensi : "sesi_id"
    profile ||..o{ absensi : "profile_id"
    profile_group |o..o{ absensi : "source_profile_group_id"
    family |o..o{ absensi : "family_id"
    absensi_alasan |o..o{ absensi : "alasan_id"
    profile |o..o{ absensi : "dicatat_oleh_profile_id"
```

```mermaid
erDiagram
    direction TB
    jadwal_calon_sk ||..o{ absensi_calon_sk : "jadwal_id"
    registration_sk ||..o{ absensi_calon_sk : "registration_sk_id"
    profile |o..o{ absensi_calon_sk : "dicatat_oleh"
```

```mermaid
erDiagram
    direction TB
    family ||..o{ absensi_family_link : "family_id"
    absensi ||--o{ absensi_family_link : "sesi_id, child_profile_id"
    absensi ||--o{ absensi_family_link : "sesi_id, companion_profile_id"
    absensi ||--o{ absensi_guest : "sesi_id, child_profile_id"
```

```mermaid
erDiagram
    direction TB
    group ||..o{ absensi_sesi : "group_id"
    sk_meeting |o..o{ absensi_sesi : "meeting_id"
    profile |o..o{ absensi_sesi : "cancelled_by"
    profile ||..o{ absensi_sesi : "dibuat_oleh_profile_id"
    profile ||..o{ bor_class : "created_by"
```

```mermaid
erDiagram
    direction TB
    bor_class ||--o{ bor_class_member : "class_id"
    profile_group ||--o{ bor_class_member : "profile_group_id"
    bor_class ||--o{ bor_class_officer : "class_id"
    profile ||--o{ bor_class_officer : "profile_id"
```

```mermaid
erDiagram
    direction TB
    event_type |o..o{ event : "event_type_id"
    group |o..o{ event_group : "group_id"
    event |o..o{ event_group : "event_id"
    group_type |o..o{ group : "group_type_id"
```

```mermaid
erDiagram
    direction TB
    group_type ||--o| group_type_attendance_policy : "type_id"
    registration_sk |o..o{ message_log : "registration_sk_id"
```

```mermaid
erDiagram
    direction TB
    user |o..o{ profile : "user_id"
    profile |o..o{ profile_family : "profile_id"
    family |o..o{ profile_family : "family_id"
```

```mermaid
erDiagram
    direction TB
    profile |o..o{ profile_group : "profile_id"
    group |o..o{ profile_group : "group_id"
    group |o..o{ profile_group : "group_id, group_active_ktb"
    visi_misi |o..o{ registration_sk : "visi_misi_id"
```

```mermaid
erDiagram
    direction TB
    registration_sk |o..o{ registration_sk_children : "registration_sk_id"
    registration_sk |o..o{ registration_sk_interviewer : "registration_sk_id"
    profile |o..o{ registration_sk_interviewer : "profile_id"
    registration_sk |o..o{ registration_sk_parents : "registration_sk_id"
```

```mermaid
erDiagram
    direction TB
    registration_sk |o..o{ registration_sk_reference : "registration_sk_id"
    bor_class |o..o{ sk_meeting : "bor_class_id"
    profile ||..o{ sk_meeting : "created_by"
    profile |o..o{ sk_meeting : "cancelled_by"
```

```mermaid
erDiagram
    direction TB
    setting |o..o{ visi_misi : "pilih_sk_id"
    setting |o..o{ visi_misi : "jadwal_visi_misi_id"
    family |o..o{ visi_misi : "family_id"
    profile |o..o{ visi_misi : "owner_profile_id"
    setting |o..o{ visi_misi : "period_id"
```

Tabel tanpa garis pada diagram ini: `sk_wa_template`.
