import { boolean, integer, uniqueIndex, index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { profile, registrationSK } from "./schema";

export type Role = "admin" | "karyawan" | "interviewer" | "anggota";

export const authAccount = pgTable("auth_account", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  phone: text("phone"),
  active: boolean("active").notNull().default(true),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  passwordHash: text("password_hash").notNull(),
  roles: jsonb("roles").$type<Role[]>().default([]).notNull(), // transisi; diganti profile_role di Tahap 1b
  profileId: uuid("profile_id").references(() => profile.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, t => [uniqueIndex("auth_account_profile_uq").on(t.profileId)]);

export const loginLimit = pgTable("login_limit", {
  email: text("email").primaryKey(),
  attempts: integer("attempts").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export const authSession = pgTable("auth_session", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  accountId: uuid("account_id").notNull().references(() => authAccount.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Jadwal wawancara: satu pendaftaran boleh punya beberapa pewawancara. */
export const interviewSchedule = pgTable("interview_schedule", {
  id: uuid("id").primaryKey().defaultRandom(),
  registrationSKID: uuid("registration_sk_id").notNull().references(() => registrationSK.id, { onDelete: "cascade" }),
  interviewerId: uuid("interviewer_id").notNull().references(() => authAccount.id), // transisi
  interviewerProfileId: uuid("interviewer_profile_id").references(() => profile.id), // Tahap 1c
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  mode: text("mode").default("onsite").notNull(), // onsite | online
  location: text("location"),
  meetingLink: text("meeting_link"),
  status: text("status").default("terjadwal").notNull(), // terjadwal | selesai | batal
  notes: text("notes"),
  recommendation: text("recommendation"), // direkomendasikan | dipertimbangkan | tidak_direkomendasikan
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("interview_interviewer_idx").on(t.interviewerId, t.scheduledAt)]);
