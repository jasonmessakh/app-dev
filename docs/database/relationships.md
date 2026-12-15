# Peta relasi fisik

Setiap baris mewakili satu FK dalam snapshot. Aksi merujuk ke perubahan baris induk. Baca README.md untuk hubungan yang dijaga di aplikasi.

## schema-admin.ts

| Anak | Induk | Constraint | ON DELETE | ON UPDATE |
| --- | --- | --- | --- | --- |
| `attendance_record.session_id` | `attendance_session.id` | `attendance_record_session_id_attendance_session_id_fk` | cascade | no action |
| `attendance_record.registration_sk_id` | `registration_sk.id` | `attendance_record_registration_sk_id_registration_sk_id_fk` | cascade | no action |
| `attendance_record.recorded_by` | `auth_account.id` | `attendance_record_recorded_by_auth_account_id_fk` | no action | no action |
| `daftar_ulang.registration_sk_id` | `registration_sk.id` | `daftar_ulang_registration_sk_id_registration_sk_id_fk` | cascade | no action |
| `daftar_ulang.activated_by` | `auth_account.id` | `daftar_ulang_activated_by_auth_account_id_fk` | no action | no action |
| `group_history.actor_id` | `auth_account.id` | `group_history_actor_id_auth_account_id_fk` | no action | no action |
| `group_history.group_id` | `group.id` | `group_history_group_id_group_id_fk` | no action | no action |
| `group_history.type_id` | `group_type.id` | `group_history_type_id_group_type_id_fk` | no action | no action |
| `group_history.profile_id` | `profile.id` | `group_history_profile_id_profile_id_fk` | no action | no action |
| `persembahan.profile_id` | `profile.id` | `persembahan_profile_id_profile_id_fk` | cascade | no action |

## schema-auth.ts

| Anak | Induk | Constraint | ON DELETE | ON UPDATE |
| --- | --- | --- | --- | --- |
| `auth_account.profile_id` | `profile.id` | `auth_account_profile_id_profile_id_fk` | set null | no action |
| `auth_session.account_id` | `auth_account.id` | `auth_session_account_id_auth_account_id_fk` | cascade | no action |
| `interview_schedule.registration_sk_id` | `registration_sk.id` | `interview_schedule_registration_sk_id_registration_sk_id_fk` | cascade | no action |
| `interview_schedule.interviewer_id` | `auth_account.id` | `interview_schedule_interviewer_id_auth_account_id_fk` | no action | no action |
| `interview_schedule.interviewer_profile_id` | `profile.id` | `interview_schedule_interviewer_profile_id_profile_id_fk` | no action | no action |

## schema-core.ts

| Anak | Induk | Constraint | ON DELETE | ON UPDATE |
| --- | --- | --- | --- | --- |
| `notification.user_id` | `user.id` | `notification_user_id_user_id_fk` | cascade | no action |
| `profile_role.profile_id` | `profile.id` | `profile_role_profile_id_profile_id_fk` | cascade | no action |
| `profile_role.role_code` | `role.code` | `profile_role_role_code_role_code_fk` | no action | cascade |
| `profile_role.granted_by` | `profile.id` | `profile_role_granted_by_profile_id_fk` | set null | no action |

## schema-forms.ts

| Anak | Induk | Constraint | ON DELETE | ON UPDATE |
| --- | --- | --- | --- | --- |
| `form_answer.response_id` | `form_response.id` | `form_answer_response_id_form_response_id_fk` | cascade | no action |
| `form_answer.question_id` | `form_question.id` | `form_answer_question_id_form_question_id_fk` | no action | no action |
| `form_question.version_id` | `form_version.id` | `form_question_version_id_form_version_id_fk` | cascade | no action |
| `form_question.section_id` | `form_section.id` | `form_question_section_id_form_section_id_fk` | cascade | no action |
| `form_response.version_id` | `form_version.id` | `form_response_version_id_form_version_id_fk` | no action | no action |
| `form_section.version_id` | `form_version.id` | `form_section_version_id_form_version_id_fk` | cascade | no action |
| `form_version.form_id` | `form.id` | `form_version_form_id_form_id_fk` | cascade | no action |

## schema-hr.ts

| Anak | Induk | Constraint | ON DELETE | ON UPDATE |
| --- | --- | --- | --- | --- |
| `hr_allocation.request_id` | `hr_request.id` | `hr_allocation_request_id_hr_request_id_fk` | no action | no action |
| `hr_allocation.entitlement_id` | `hr_entitlement.id` | `hr_allocation_entitlement_id_hr_entitlement_id_fk` | no action | no action |
| `hr_assignment.employee_id` | `hr_employee.id` | `hr_assignment_employee_id_hr_employee_id_fk` | no action | no action |
| `hr_assignment.department_id` | `hr_department.id` | `hr_assignment_department_id_hr_department_id_fk` | no action | no action |
| `hr_attachment.request_id` | `hr_request.id` | `hr_attachment_request_id_hr_request_id_fk` | no action | no action |
| `hr_calendar_day.department_id` | `hr_department.id` | `hr_calendar_day_department_id_hr_department_id_fk` | no action | no action |
| `hr_correction_charge.request_id` | `hr_request.id` | `hr_correction_charge_request_id_hr_request_id_fk` | cascade | no action |
| `hr_decision.request_id` | `hr_request.id` | `hr_decision_request_id_hr_request_id_fk` | no action | no action |
| `hr_decision.actor_id` | `profile.id` | `hr_decision_actor_id_profile_id_fk` | no action | no action |
| `hr_employee.profile_id` | `profile.id` | `hr_employee_profile_id_profile_id_fk` | no action | no action |
| `hr_entitlement.employee_id` | `hr_employee.id` | `hr_entitlement_employee_id_hr_employee_id_fk` | no action | no action |
| `hr_evaluation.employee_id` | `hr_employee.id` | `hr_evaluation_employee_id_hr_employee_id_fk` | no action | no action |
| `hr_evaluation.evaluator_id` | `hr_employee.id` | `hr_evaluation_evaluator_id_hr_employee_id_fk` | no action | no action |
| `hr_evaluation_item.evaluation_id` | `hr_evaluation.id` | `hr_evaluation_item_evaluation_id_hr_evaluation_id_fk` | cascade | no action |
| `hr_leave_ledger.entitlement_id` | `hr_entitlement.id` | `hr_leave_ledger_entitlement_id_hr_entitlement_id_fk` | no action | no action |
| `hr_leave_ledger.request_id` | `hr_request.id` | `hr_leave_ledger_request_id_hr_request_id_fk` | no action | no action |
| `hr_leave_ledger.actor_id` | `profile.id` | `hr_leave_ledger_actor_id_profile_id_fk` | no action | no action |
| `hr_mandatory_batch.department_id` | `hr_department.id` | `hr_mandatory_batch_department_id_hr_department_id_fk` | no action | no action |
| `hr_mandatory_batch.actor_id` | `profile.id` | `hr_mandatory_batch_actor_id_profile_id_fk` | no action | no action |
| `hr_policy.department_id` | `hr_department.id` | `hr_policy_department_id_hr_department_id_fk` | no action | no action |
| `hr_reporting_line.employee_id` | `hr_employee.id` | `hr_reporting_line_employee_id_hr_employee_id_fk` | no action | no action |
| `hr_reporting_line.manager_id` | `hr_employee.id` | `hr_reporting_line_manager_id_hr_employee_id_fk` | no action | no action |
| `hr_request.employee_id` | `hr_employee.id` | `hr_request_employee_id_hr_employee_id_fk` | no action | no action |
| `hr_request.type_id` | `hr_leave_type.id` | `hr_request_type_id_hr_leave_type_id_fk` | no action | no action |
| `hr_request.assigned_approver` | `hr_employee.id` | `hr_request_assigned_approver_hr_employee_id_fk` | no action | no action |
| `hr_request_correction.request_id` | `hr_request.id` | `hr_request_correction_request_id_hr_request_id_fk` | no action | no action |
| `hr_request_correction.actor_id` | `profile.id` | `hr_request_correction_actor_id_profile_id_fk` | no action | no action |
| `hr_request_correction.previous_type_id` | `hr_leave_type.id` | `hr_request_correction_previous_type_id_hr_leave_type_id_fk` | no action | no action |
| `hr_request_correction.next_type_id` | `hr_leave_type.id` | `hr_request_correction_next_type_id_hr_leave_type_id_fk` | no action | no action |
| `hr_request_day.request_id` | `hr_request.id` | `hr_request_day_request_id_hr_request_id_fk` | no action | no action |
| `hr_request_day.employee_id` | `hr_employee.id` | `hr_request_day_employee_id_hr_employee_id_fk` | no action | no action |
| `hr_request_day.department_id` | `hr_department.id` | `hr_request_day_department_id_hr_department_id_fk` | no action | no action |

## schema.ts

| Anak | Induk | Constraint | ON DELETE | ON UPDATE |
| --- | --- | --- | --- | --- |
| `absensi.sesi_id` | `absensi_sesi.id` | `absensi_sesi_id_absensi_sesi_id_fk` | no action | no action |
| `absensi.profile_id` | `profile.id` | `absensi_profile_id_profile_id_fk` | no action | no action |
| `absensi.source_profile_group_id` | `profile_group.id` | `absensi_source_profile_group_id_profile_group_id_fk` | no action | no action |
| `absensi.family_id` | `family.id` | `absensi_family_id_family_id_fk` | no action | no action |
| `absensi.alasan_id` | `absensi_alasan.id` | `absensi_alasan_id_absensi_alasan_id_fk` | no action | no action |
| `absensi.dicatat_oleh_profile_id` | `profile.id` | `absensi_dicatat_oleh_profile_id_profile_id_fk` | no action | no action |
| `absensi_calon_sk.jadwal_id` | `jadwal_calon_sk.id` | `absensi_calon_sk_jadwal_id_jadwal_calon_sk_id_fk` | cascade | no action |
| `absensi_calon_sk.registration_sk_id` | `registration_sk.id` | `absensi_calon_sk_registration_sk_id_registration_sk_id_fk` | cascade | no action |
| `absensi_calon_sk.dicatat_oleh` | `profile.id` | `absensi_calon_sk_dicatat_oleh_profile_id_fk` | no action | no action |
| `absensi_family_link.family_id` | `family.id` | `absensi_family_link_family_id_family_id_fk` | no action | no action |
| `absensi_family_link.sesi_id, child_profile_id` | `absensi.sesi_id, profile_id` | `absensi_family_child_fk` | no action | no action |
| `absensi_family_link.sesi_id, companion_profile_id` | `absensi.sesi_id, profile_id` | `absensi_family_companion_fk` | no action | no action |
| `absensi_guest.sesi_id, child_profile_id` | `absensi.sesi_id, profile_id` | `absensi_guest_child_fk` | no action | no action |
| `absensi_sesi.group_id` | `group.id` | `absensi_sesi_group_id_group_id_fk` | no action | no action |
| `absensi_sesi.meeting_id` | `sk_meeting.id` | `absensi_sesi_meeting_id_sk_meeting_id_fk` | no action | no action |
| `absensi_sesi.cancelled_by` | `profile.id` | `absensi_sesi_cancelled_by_profile_id_fk` | no action | no action |
| `absensi_sesi.dibuat_oleh_profile_id` | `profile.id` | `absensi_sesi_dibuat_oleh_profile_id_profile_id_fk` | no action | no action |
| `bor_class.created_by` | `profile.id` | `bor_class_created_by_profile_id_fk` | no action | no action |
| `bor_class_member.class_id` | `bor_class.id` | `bor_class_member_class_id_bor_class_id_fk` | no action | no action |
| `bor_class_member.profile_group_id` | `profile_group.id` | `bor_class_member_profile_group_id_profile_group_id_fk` | no action | no action |
| `bor_class_officer.class_id` | `bor_class.id` | `bor_class_officer_class_id_bor_class_id_fk` | no action | no action |
| `bor_class_officer.profile_id` | `profile.id` | `bor_class_officer_profile_id_profile_id_fk` | no action | no action |
| `event.event_type_id` | `event_type.id` | `event_event_type_id_event_type_id_fk` | no action | no action |
| `event_group.group_id` | `group.id` | `event_group_group_id_group_id_fk` | no action | no action |
| `event_group.event_id` | `event.id` | `event_group_event_id_event_id_fk` | no action | no action |
| `group.group_type_id` | `group_type.id` | `group_group_type_id_group_type_id_fk` | no action | no action |
| `group_type_attendance_policy.type_id` | `group_type.id` | `group_type_attendance_policy_type_id_group_type_id_fk` | no action | no action |
| `message_log.registration_sk_id` | `registration_sk.id` | `message_log_registration_sk_id_registration_sk_id_fk` | no action | no action |
| `profile.user_id` | `user.id` | `profile_user_id_user_id_fk` | no action | no action |
| `profile_family.profile_id` | `profile.id` | `profile_family_profile_id_profile_id_fk` | no action | no action |
| `profile_family.family_id` | `family.id` | `profile_family_family_id_family_id_fk` | no action | no action |
| `profile_group.profile_id` | `profile.id` | `profile_group_profile_id_profile_id_fk` | no action | no action |
| `profile_group.group_id` | `group.id` | `profile_group_group_id_group_id_fk` | no action | no action |
| `profile_group.group_id, group_active_ktb` | `group.id, active_ktb` | `profile_group_ktb_state_fk` | no action | cascade |
| `registration_sk.visi_misi_id` | `visi_misi.id` | `registration_sk_visi_misi_id_visi_misi_id_fk` | no action | no action |
| `registration_sk_children.registration_sk_id` | `registration_sk.id` | `registration_sk_children_registration_sk_id_registration_sk_id_fk` | cascade | no action |
| `registration_sk_interviewer.registration_sk_id` | `registration_sk.id` | `registration_sk_interviewer_registration_sk_id_registration_sk_id_fk` | cascade | no action |
| `registration_sk_interviewer.profile_id` | `profile.id` | `registration_sk_interviewer_profile_id_profile_id_fk` | no action | no action |
| `registration_sk_parents.registration_sk_id` | `registration_sk.id` | `registration_sk_parents_registration_sk_id_registration_sk_id_fk` | cascade | no action |
| `registration_sk_reference.registration_sk_id` | `registration_sk.id` | `registration_sk_reference_registration_sk_id_registration_sk_id_fk` | cascade | no action |
| `sk_meeting.bor_class_id` | `bor_class.id` | `sk_meeting_bor_class_id_bor_class_id_fk` | no action | no action |
| `sk_meeting.created_by` | `profile.id` | `sk_meeting_created_by_profile_id_fk` | no action | no action |
| `sk_meeting.cancelled_by` | `profile.id` | `sk_meeting_cancelled_by_profile_id_fk` | no action | no action |
| `visi_misi.pilih_sk_id` | `setting.id` | `visi_misi_pilih_sk_id_setting_id_fk` | no action | no action |
| `visi_misi.jadwal_visi_misi_id` | `setting.id` | `visi_misi_jadwal_visi_misi_id_setting_id_fk` | no action | no action |
| `visi_misi.family_id` | `family.id` | `visi_misi_family_id_family_id_fk` | no action | no action |
| `visi_misi.owner_profile_id` | `profile.id` | `visi_misi_owner_profile_id_profile_id_fk` | no action | no action |
| `visi_misi.period_id` | `setting.id` | `visi_misi_period_id_setting_id_fk` | no action | no action |
