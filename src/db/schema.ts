import { sql } from "drizzle-orm";
import { check, pgTable, uuid, text, timestamp, date, boolean, integer, jsonb, index, uniqueIndex, primaryKey, foreignKey, pgView, type AnyPgColumn } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at").defaultNow().notNull();

/* ===== Tabel yang sudah ada (dari Xano) ===== */
export const users = pgTable("user", {
  id: id(), createdAt: createdAt(),
  email: text("email").unique(), password: text("password"),
  firebaseID: text("firebase_id"), fcmToken: text("fcm_token"), emailVerified: boolean("email_verified"),
});

export const profile = pgTable("profile", {
  id: id(), createdAt: createdAt(),
  fotoProfile: text("foto_profile"), fullName: text("full_name"), counter: integer("counter"),
  memberCode: integer("member_code"), vaAccount: text("va_account"), firstName: text("first_name"),
  lastName: text("last_name"), gender: text("gender"), birthday: date("birthday"), agama: text("agama"),
  profileHP: text("profile_hp"), profileEmail: text("profile_email"), alamatRumah: text("alamat_rumah"),
  relationshipStatus: text("relationship_status"), gereja: text("gereja"), pelayanan: text("pelayanan"),
  alatMusik: text("alat_musik"), lapJanjiIman: text("lap_janji_iman"),
  userID: uuid("user_id").references(() => users.id),
  isMember: boolean("is_member"), isKonseling: boolean("is_konseling"), isRoleAdmin: boolean("is_role_admin"),
  isRoleInterviewer: boolean("is_role_interviewer"), isRoleKonselor: boolean("is_role_konselor"),
  isRoleKonselorAdmin: boolean("is_role_konselor_admin"), isRoleChild: boolean("is_role_child"),
  isRoleSuperAdmin: boolean("is_role_super_admin"), isRoleAtasan1: boolean("is_role_atasan1"),
  isRoleAtasan2: boolean("is_role_atasan2"), isRoleKaryawan: boolean("is_role_karyawan"),
  isRoleHrd: boolean("is_role_hrd"), isRoleFinance: boolean("is_role_finance"),
  isJanjiIman: boolean("is_janji_iman"), isReReg: boolean("is_re_reg"), isMaintenance: boolean("is_maintenance"),
});

export const family = pgTable("family", { id: id(), createdAt: createdAt(),
  familyName: text("family_name"), familyAddress: text("family_address"), marriageDate: date("marriage_date") });
export const profileFamily = pgTable("profile_family", { id: id(), createdAt: createdAt(),
  profileID: uuid("profile_id").references(() => profile.id), familyID: uuid("family_id").references(() => family.id),
  familyRoleName: text("family_role_name") },
  (t) => [uniqueIndex("profile_family_uq").on(t.profileID, t.familyID), index("profile_family_family_idx").on(t.familyID)]);
export const groupType = pgTable("group_type", { id: id(), createdAt: createdAt(),
  isActive: boolean("is_active").default(true).notNull(), groupTypeName: text("group_type_name"), groupTypeParentID: uuid("group_type_parent_id"),
  isParent: boolean("is_parent"), groupTypeSorting: integer("group_type_sorting") });
export const group = pgTable("group", { id: id(), createdAt: createdAt(),
  groupName: text("group_name"), groupDescription: text("group_description"),
  groupTypeID: uuid("group_type_id").references(() => groupType.id), fotoGroup: text("foto_group"),
  infoGroup: text("info_group"), ketuaGroup: text("ketua_group"), groupSorting: integer("group_sorting"),
  jumlahPertemuan: integer("jumlah_pertemuan"), isActive: boolean("is_active"),
  activeKtb: boolean("active_ktb").generatedAlwaysAs(sql`is_active IS TRUE AND group_type_id IS NOT DISTINCT FROM '1ddb619d-66dc-4cab-bd1a-5b785052af82'::uuid`),
}, t => [uniqueIndex("group_ktb_state_uq").on(t.id,t.activeKtb)]);
export const profileGroup = pgTable("profile_group", { id: id(), createdAt: createdAt(),
  profileID: uuid("profile_id").references(() => profile.id), groupID: uuid("group_id").references(() => group.id),
  // A composite foreign key propagates group reclassification and archiving atomically.
  groupActiveKtb: boolean("group_active_ktb").default(false).notNull(),
  activeKtbProfileId: uuid("active_ktb_profile_id")
    .generatedAlwaysAs(sql`CASE WHEN group_id IS NOT NULL AND group_active_ktb AND status='Aktif'
      AND (is_anggota IS TRUE OR is_pengurus IS TRUE) THEN profile_id END`).unique("profile_group_active_ktb_uq"),
  autoCompanion: boolean("auto_companion").default(false).notNull(),
  isPendamping: boolean("is_pendamping"), isAnggota: boolean("is_anggota"), isPengurus: boolean("is_pengurus"),
  status: text("status", { enum: ["Aktif", "Cuti", "Lulus", "Nonaktif"] }).notNull() },
  (t) => [check("profile_group_status_ok", sql`${t.status} IN ('Aktif', 'Cuti', 'Lulus', 'Nonaktif')`),
    foreignKey({ name: "profile_group_ktb_state_fk", columns: [t.groupID,t.groupActiveKtb], foreignColumns: [group.id,group.activeKtb] }).onUpdate("cascade"),
    check("profile_group_auto_companion_ok", sql`NOT ${t.autoCompanion} OR ${t.isPendamping} IS TRUE`),
    uniqueIndex("profile_group_uq").on(t.profileID, t.groupID), index("profile_group_group_idx").on(t.groupID)]);
export const eventType = pgTable("event_type", { id: id(), createdAt: createdAt(), eventTypeName: text("event_type_name") });
export const event = pgTable("event", { id: id(), createdAt: createdAt(),
  eventName: text("event_name"), semester: text("semester"), eventKeBerapa: integer("event_ke_berapa"),
  eventDate: timestamp("event_date"), isEventGabungan: boolean("is_event_gabungan"),
  eventTypeID: uuid("event_type_id").references(() => eventType.id) });
export const eventGroup = pgTable("event_group", { id: id(), createdAt: createdAt(),
  groupID: uuid("group_id").references(() => group.id), eventID: uuid("event_id").references(() => event.id) });

/* ===== TABEL BARU: Setting generik (pilihan dropdown yang bisa diedit admin) ===== */
export const setting = pgTable("setting", {
  id: id(), createdAt: createdAt(),
  category: text("category").notNull(),      // contoh: "visi_misi_jadwal", "pilihan_sk"
  label: text("label").notNull(),            // teks yang tampil di dropdown
  value: text("value"),                      // nilai teknis (opsional)
  extra: jsonb("extra"),                     // data tambahan bebas, mis. {tanggal, lokasi}
  sorting: integer("sorting").default(0),
  isActive: boolean("is_active").default(true).notNull(),
}, (t) => [index("setting_category_idx").on(t.category)]);

/* ===== TABEL BARU: Visi Misi (pintu masuk) ===== */
export const visiMisi = pgTable("visi_misi", {
  id: id(), createdAt: createdAt(),
  alamatLengkap: text("alamat_lengkap").notNull(),
  namaAyah: text("nama_ayah").notNull(), waAyah: text("wa_ayah").notNull(),
  emailAyah: text("email_ayah").notNull(), tglLahirAyah: date("tgl_lahir_ayah"),
  namaIbu: text("nama_ibu").notNull(), waIbu: text("wa_ibu").notNull(),
  emailIbu: text("email_ibu").notNull(), tglLahirIbu: date("tgl_lahir_ibu"),
  tglAnniversary: date("tgl_anniversary"),
  pilihSKID: uuid("pilih_sk_id").references(() => setting.id),          // category = pilihan_sk
  namaAnak: text("nama_anak").notNull(), tglLahirAnak: date("tgl_lahir_anak").notNull(),
  kelasAnak: text("kelas_anak"), sekolahAnak: text("sekolah_anak"),
  namaKakak1: text("nama_kakak1"), tglLahirKakak1: date("tgl_lahir_kakak1"),
  kelasKakak1: text("kelas_kakak1"), sekolahKakak1: text("sekolah_kakak1"),
  namaKakak2: text("nama_kakak2"), tglLahirKakak2: date("tgl_lahir_kakak2"),
  kelasKakak2: text("kelas_kakak2"), sekolahKakak2: text("sekolah_kakak2"),
  jadwalVisiMisiID: uuid("jadwal_visi_misi_id").references(() => setting.id), // category = visi_misi_jadwal
  riwayatVisiMisiBPE: text("riwayat_visi_misi_bpe"),
  alasan: text("alasan").notNull(), pertanyaan: text("pertanyaan"),
  anggotaJemaat: text("anggota_jemaat"), beribadahDi: text("beribadah_di"),
  status: text("status").default("baru").notNull(),   // baru | difollowup | lanjut | stop
  registrationSKID: uuid("registration_sk_id"),
  familyId: uuid("family_id").references(() => family.id),
  ownerProfileId: uuid("owner_profile_id").references(() => profile.id),
  periodId: uuid("period_id").references(() => setting.id),
}, t => [
  uniqueIndex("visi_misi_family_period_uq").on(t.familyId, t.periodId),
  check("visi_misi_member_context", sql`num_nonnulls(${t.familyId}, ${t.ownerProfileId}, ${t.periodId}) IN (0,3)`),
]);

/* ===== Pendaftaran SK (sudah ada + kolom penghubung) ===== */
export const registrationSK = pgTable("registration_sk", {
  id: id(), createdAt: createdAt(),
  visiMisiID: uuid("visi_misi_id").references(() => visiMisi.id),
  spouse: text("spouse"), pilihSK: text("pilih_sk"), periode: text("periode"), payment: text("payment"),
  visiMisi: text("visi_misi"), paymentProof: text("payment_proof"),
  fullNameHusband: text("full_name_husband"), hpHusband: text("hp_husband"),
  fullNameWife: text("full_name_wife"), hpWife: text("hp_wife"), marriageDate: date("marriage_date"),
  address: text("address"), address2: text("address2"),
  husbandAddressWorkDailyActivities: text("husband_address_work_daily_activities"),
  wifeAddressWorkDailyActivities: text("wife_address_work_daily_activities"),
  fillFormIs: text("fill_form_is"), knowSKfrom: text("know_sk_from"), hopes: text("hopes"),
  difficultiesChallenges: text("difficulties_challenges"), notes: text("notes"),
  status: text("status").default("diajukan"), // diajukan | diterima | undangan_terkirim | wawancara | lulus | ditolak
  isMember: boolean("is_member"),
});

export const registrationSKChildren = pgTable("registration_sk_children", { id: id(), createdAt: createdAt(),
  registrationSKID: uuid("registration_sk_id").references(() => registrationSK.id, { onDelete: "cascade" }),
  noChild: integer("no_child"), fullNameChild: text("full_name_child"), birthday: date("birthday"),
  gender: text("gender"), isRegister: boolean("is_register").default(false) });

/* Kolom pertanyaan panjang RegistrationSKParents & Reference disimpan apa adanya di `answers` (jsonb)
   dengan key yang SAMA seperti di Xano (siapaOrangMemperkenalkan, visiBIKAdalah, dst). */
export const registrationSKParents = pgTable("registration_sk_parents", { id: id(), createdAt: createdAt(),
  registrationSKID: uuid("registration_sk_id").references(() => registrationSK.id, { onDelete: "cascade" }),
  parentsRole: text("parents_role"), // suami | istri
  fullNameParents: text("full_name_parents"), hpParents: text("hp_parents"), emailParents: text("email_parents"),
  birthdayParents: date("birthday_parents"),
  answers: jsonb("answers").$type<Record<string, string | string[]>>(),
  token: uuid("token").defaultRandom().notNull().unique(),   // link unik dari admin
  isFill: boolean("is_fill").default(false) });

export const registrationSKReference = pgTable("registration_sk_reference", { id: id(), createdAt: createdAt(),
  registrationSKID: uuid("registration_sk_id").references(() => registrationSK.id, { onDelete: "cascade" }),
  noReference: integer("no_reference"), fullNameReference: text("full_name_reference"),
  hpReference: text("hp_reference"), emailReference: text("email_reference"),
  relationshipReference: text("relationship_reference"),
  answers: jsonb("answers").$type<Record<string, string | string[]>>(),
  token: uuid("token").defaultRandom().notNull().unique(),
  isFill: boolean("is_fill").default(false) });

export const registrationSKInterviewer = pgTable("registration_sk_interviewer", { id: id(), createdAt: createdAt(),
  registrationSKID: uuid("registration_sk_id").references(() => registrationSK.id, { onDelete: "cascade" }),
  profileID: uuid("profile_id").references(() => profile.id),
  eventDate: timestamp("event_date"), lokasi: text("lokasi"), status: text("status").default("dijadwalkan") });

/* ===== TABEL BARU: Jadwal & Absensi Calon SK (fleksibel) ===== */
export const jadwalCalonSK = pgTable("jadwal_calon_sk", { id: id(), createdAt: createdAt(),
  judul: text("judul").notNull(), tanggal: timestamp("tanggal").notNull(), lokasi: text("lokasi"), keterangan: text("keterangan") });

export const absensiCalonSK = pgTable("absensi_calon_sk", { id: id(), createdAt: createdAt(),
  jadwalID: uuid("jadwal_id").references(() => jadwalCalonSK.id, { onDelete: "cascade" }).notNull(),
  registrationSKID: uuid("registration_sk_id").references(() => registrationSK.id, { onDelete: "cascade" }).notNull(),
  hadirAyah: boolean("hadir_ayah").default(false), hadirIbu: boolean("hadir_ibu").default(false),
  catatan: text("catatan"), dicatatOleh: uuid("dicatat_oleh").references(() => profile.id) });

/* ===== Log pesan otomatis ===== */
export const messageLog = pgTable("message_log", { id: id(), createdAt: createdAt(),
  registrationSKID: uuid("registration_sk_id").references(() => registrationSK.id),
  penerima: text("penerima"), channel: text("channel"), link: text("link"), status: text("status") });

/* Absensi anggota SK, independen dari jadwal dan pendaftaran calon. */
export const absensiAlasan = pgTable("absensi_alasan", {
  id: id(),
  label: text("label").notNull(),
  urutan: integer("urutan").notNull().default(0),
  aktif: boolean("aktif").notNull().default(true),
}, t => [uniqueIndex("absensi_alasan_label_uq").on(sql`lower(trim(${t.label}))`)]);

export const skWaTemplate = pgTable("sk_wa_template", {
  actionKey: text("action_key").primaryKey(),
  body: text("body").notNull(),
});

// Overrides are keyed by type UUID. The effective settings views also cover types imported later.
export const groupTypeAttendancePolicy = pgTable("group_type_attendance_policy", {
  typeId: uuid("type_id").primaryKey().references(() => groupType.id),
  includeOfficers: boolean("include_officers").notNull(),
  splitOfficers: boolean("split_officers").notNull(),
  trackCompanions: boolean("track_companions").notNull(),
  childClass: boolean("child_class").notNull(),
  version: integer("version").notNull(),
}, t => [
  check("group_policy_version_ok", sql`${t.version} >= 1`),
  check("group_policy_officers_ok", sql`NOT ${t.splitOfficers} OR ${t.includeOfficers}`),
  check("group_policy_companions_ok", sql`NOT ${t.trackCompanions} OR ${t.childClass}`),
]);

// Known type IDs stay stable when an administrator renames or imports a group.
export const groupTypeAttendanceSettings = pgView("group_type_attendance_settings", {
  typeId: uuid("type_id").notNull(),
  includeOfficers: boolean("include_officers").notNull(),
  splitOfficers: boolean("split_officers").notNull(),
  trackCompanions: boolean("track_companions").notNull(),
  childClass: boolean("child_class").notNull(),
  version: integer("version").notNull(),
}).as(sql`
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
`);

export const groupAttendancePolicy = pgView("group_attendance_policy", {
  groupId: uuid("group_id").notNull(),
  typeId: uuid("type_id"),
  includeOfficers: boolean("include_officers").notNull(),
  splitOfficers: boolean("split_officers").notNull(),
  trackCompanions: boolean("track_companions").notNull(),
  childClass: boolean("child_class").notNull(),
  version: integer("version").notNull(),
}).as(sql`
  SELECT g.id AS group_id, g.group_type_id AS type_id,
         coalesce(p.include_officers, false) AS include_officers,
         coalesce(p.split_officers, false) AS split_officers,
         coalesce(p.track_companions, false) AS track_companions,
         coalesce(p.child_class, false) AS child_class, coalesce(p.version, 0) AS version
    FROM "group" g LEFT JOIN group_type_attendance_settings p ON p.type_id=g.group_type_id
`);

export const borClass = pgTable("bor_class", {
  id: id(),
  nama: text("nama").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: uuid("created_by").notNull().references(() => profile.id),
}, t => [check("bor_class_name_ok", sql`length(trim(${t.nama})) BETWEEN 1 AND 200`)]);

export const borClassMember = pgTable("bor_class_member", {
  classId: uuid("class_id").notNull().references(() => borClass.id),
  profileGroupId: uuid("profile_group_id").notNull().references(() => profileGroup.id),
}, t => [primaryKey({ columns: [t.classId, t.profileGroupId] }), index("bor_class_member_assignment_idx").on(t.profileGroupId)]);

export const borClassOfficer = pgTable("bor_class_officer", {
  classId: uuid("class_id").notNull().references(() => borClass.id),
  profileId: uuid("profile_id").notNull().references(() => profile.id),
}, t => [primaryKey({ columns: [t.classId, t.profileId] }), index("bor_class_officer_profile_idx").on(t.profileId)]);

function cancellationState(at: AnyPgColumn, actor: AnyPgColumn, reason: AnyPgColumn) {
  return sql`(${at} IS NULL AND ${actor} IS NULL AND ${reason} IS NULL)
    OR (${at} IS NOT NULL AND ${actor} IS NOT NULL AND ${reason} IS NOT NULL AND length(trim(${reason})) BETWEEN 1 AND 500)`;
}

export const skMeeting = pgTable("sk_meeting", {
  id: id(),
  kind: text("kind", { enum: ["bor", "qr"] }).notNull(),
  borClassId: uuid("bor_class_id").references(() => borClass.id),
  title: text("title").notNull(),
  meetingDate: date("meeting_date").notNull(),
  counted: boolean("counted").notNull(),
  opensAt: timestamp("opens_at", {withTimezone:true}),
  closesAt: timestamp("closes_at", {withTimezone:true}),
  qrToken: text("qr_token").unique("sk_meeting_qr_token_uq"),
  createdBy: uuid("created_by").notNull().references(() => profile.id),
  cancelledAt: timestamp("cancelled_at", {withTimezone:true}),
  cancelledBy: uuid("cancelled_by").references(() => profile.id),
  cancelReason: text("cancel_reason"),
}, t => [
  check("sk_meeting_title_ok", sql`length(trim(${t.title})) BETWEEN 1 AND 200`),
  check("sk_meeting_kind_ok", sql`(${t.kind}='bor' AND ${t.borClassId} IS NOT NULL AND ${t.opensAt} IS NULL AND ${t.closesAt} IS NULL AND ${t.qrToken} IS NULL)
    OR (${t.kind}='qr' AND ${t.borClassId} IS NULL AND ${t.opensAt} IS NOT NULL AND ${t.closesAt} IS NOT NULL
      AND ${t.opensAt}<${t.closesAt} AND ${t.qrToken} IS NOT NULL AND length(trim(${t.qrToken}))>0)`),
  check("sk_meeting_cancellation_ok", cancellationState(t.cancelledAt, t.cancelledBy, t.cancelReason)),
  index("sk_meeting_date_idx").on(t.meetingDate),
  index("sk_meeting_bor_class_idx").on(t.borClassId),
]);

export const absensiSesi = pgTable("absensi_sesi", {
  id: id(),
  groupId: uuid("group_id").notNull().references(() => group.id),
  tanggalWib: date("tanggal_wib").notNull(),
  sesiKeHariIni: integer("sesi_ke_hari_ini").notNull(),
  policySnapshot: jsonb("policy_snapshot"),
  meetingId: uuid("meeting_id").references(() => skMeeting.id),
  cancelledAt: timestamp("cancelled_at", {withTimezone:true}),
  cancelledBy: uuid("cancelled_by").references(() => profile.id),
  cancelReason: text("cancel_reason"),
  dihitung: boolean("dihitung").notNull(),
  nama: text("nama"),
  dibuatOlehProfileId: uuid("dibuat_oleh_profile_id").notNull().references(() => profile.id),
  createdAt: timestamp("created_at", {withTimezone:true}).defaultNow().notNull(),
}, t => [
  uniqueIndex("absensi_sesi_meeting_group_uq").on(t.meetingId,t.groupId),
  check("absensi_sesi_cancellation_ok", cancellationState(t.cancelledAt, t.cancelledBy, t.cancelReason)),
  uniqueIndex("absensi_sesi_group_day_seq").on(t.groupId, t.tanggalWib, t.sesiKeHariIni),
  check("absensi_sesi_seq_ok", sql`${t.sesiKeHariIni} > 0`),
  check("absensi_sesi_nama_ok", sql`${t.dihitung} OR coalesce(length(trim(${t.nama})), 0) > 0`),
]);

export const absensi = pgTable("absensi", {
  id: id(),
  sesiId: uuid("sesi_id").notNull().references(() => absensiSesi.id),
  profileId: uuid("profile_id").notNull().references(() => profile.id),
  namaPeserta: text("nama_peserta").notNull(),
  sourceProfileGroupId: uuid("source_profile_group_id").references(() => profileGroup.id),
  participantKind: text("participant_kind", { enum: ["member", "child", "teacher", "companion", "officer"] }),
  familyId: uuid("family_id").references(() => family.id),
  isMasuk: boolean("is_masuk"),
  catatan: text("catatan"),
  alasanId: uuid("alasan_id").references(() => absensiAlasan.id),
  alasanLabel: text("alasan_label"),
  dicatatOlehProfileId: uuid("dicatat_oleh_profile_id").references(() => profile.id),
  createdAt: timestamp("created_at", {withTimezone:true}).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", {withTimezone:true}).defaultNow().notNull(),
  version: integer("version").default(0).notNull(),
}, t => [
  uniqueIndex("absensi_sesi_peserta_uq").on(t.sesiId, t.profileId),
  check("absensi_participant_kind_ok", sql`${t.participantKind} IN ('member', 'child', 'teacher', 'companion', 'officer')`),
  check("absensi_keterangan_ok", sql`(${t.isMasuk} IS TRUE OR ${t.catatan} IS NULL)
    AND (${t.isMasuk} IS FALSE OR ${t.alasanId} IS NULL)
    AND ((${t.alasanId} IS NULL) = (${t.alasanLabel} IS NULL))`),
]);

// Each child may reference the same parent's single attendance entry in this session.
export const absensiFamilyLink = pgTable("absensi_family_link", {
  sesiId: uuid("sesi_id").notNull(),
  childProfileId: uuid("child_profile_id").notNull(),
  companionProfileId: uuid("companion_profile_id").notNull(),
  familyId: uuid("family_id").notNull().references(() => family.id),
  familyRole: text("family_role").notNull(),
}, t => [
  primaryKey({ name: "absensi_family_link_pk", columns: [t.sesiId, t.childProfileId, t.companionProfileId] }),
  foreignKey({ name: "absensi_family_child_fk", columns: [t.sesiId, t.childProfileId], foreignColumns: [absensi.sesiId, absensi.profileId] }),
  foreignKey({ name: "absensi_family_companion_fk", columns: [t.sesiId, t.companionProfileId], foreignColumns: [absensi.sesiId, absensi.profileId] }),
  check("absensi_family_distinct_ok", sql`${t.childProfileId} <> ${t.companionProfileId}`),
  check("absensi_family_role_ok", sql`length(trim(${t.familyRole})) > 0`),
]);

export const absensiGuest = pgTable("absensi_guest", {
  sesiId: uuid("sesi_id").notNull(),
  childProfileId: uuid("child_profile_id").notNull(),
  nama: text("nama").notNull(),
  version: integer("version").default(0).notNull(),
}, t => [
  primaryKey({ name: "absensi_guest_pk", columns: [t.sesiId, t.childProfileId] }),
  foreignKey({ name: "absensi_guest_child_fk", columns: [t.sesiId, t.childProfileId], foreignColumns: [absensi.sesiId, absensi.profileId] }),
  check("absensi_guest_name_ok", sql`length(trim(${t.nama})) BETWEEN 1 AND 160`),
  check("absensi_guest_version_ok", sql`${t.version} >= 0`),
]);
