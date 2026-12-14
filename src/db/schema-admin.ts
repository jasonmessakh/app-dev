import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { group, groupType, profile, registrationSK } from "./schema";
import { authAccount } from "./schema-auth";

/** Sesi pertemuan calon SK: jadwal bebas, dibuat admin kapan saja. */
export const attendanceSession = pgTable("attendance_session", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  location: text("location"),
  sk: text("sk"), // kosong = semua SK
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Kehadiran calon SK per sesi. */
export const attendanceRecord = pgTable("attendance_record", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").notNull().references(() => attendanceSession.id, { onDelete: "cascade" }),
  registrationSKID: uuid("registration_sk_id").notNull().references(() => registrationSK.id, { onDelete: "cascade" }),
  hadir: boolean("hadir").default(false).notNull(),
  recordedBy: uuid("recorded_by").references(() => authAccount.id),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("attendance_uq").on(t.sessionId, t.registrationSKID)]);

/** Daftar ulang keluarga yang diterima. data = isian (struktur mengikuti RegistrationSKOldMember Xano). */
export const daftarUlang = pgTable("daftar_ulang", {
  id: uuid("id").primaryKey().defaultRandom(),
  registrationSKID: uuid("registration_sk_id").notNull().unique().references(() => registrationSK.id, { onDelete: "cascade" }),
  token: uuid("token").defaultRandom().notNull().unique(),
  data: jsonb("data").$type<Record<string, unknown>>(),
  status: text("status").default("menunggu").notNull(), // menunggu | terisi | aktif
  isFill: boolean("is_fill").default(false).notNull(),
  filledAt: timestamp("filled_at", { withTimezone: true }),
  familyID: uuid("family_id"),
  activatedAt: timestamp("activated_at", { withTimezone: true }),
  activatedBy: uuid("activated_by").references(() => authAccount.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Komitmen persembahan anak per periode (YYYY-S1 / YYYY-S2). Mengikuti tabel Persembahan Xano. */
export const persembahan = pgTable("persembahan", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  periode: text("periode").notNull(),
  profileID: uuid("profile_id").notNull().references(() => profile.id, { onDelete: "cascade" }),
  virtualAccount: text("virtual_account"),
  jumlahKomitmenPersembahan: integer("jumlah_komitmen_persembahan"),
  status: text("status").default("aktif"),
}, (t) => [uniqueIndex("persembahan_periode_profile_uq").on(t.periode, t.profileID)]);

export const groupHistory = pgTable("group_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  actorId: uuid("actor_id").notNull().references(() => authAccount.id),
  groupId: uuid("group_id").references(() => group.id),
  typeId: uuid("type_id").references(() => groupType.id),
  profileId: uuid("profile_id").references(() => profile.id),
  action: text("action").notNull(),
  reason: text("reason"),
  beforeState: jsonb("before_state"),
  afterState: jsonb("after_state").notNull(),
}, t => [index("group_history_group_time_idx").on(t.groupId,t.createdAt)]);
