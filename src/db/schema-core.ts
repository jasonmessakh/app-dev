import { boolean, index, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { profile, users } from "./schema";

/** Kelompok peran. Non Member tidak punya baris di profile, jadi tidak punya peran. */
export const roleKelompok = pgEnum("role_kelompok", ["member", "staff", "admin"]);

export const role = pgTable("role", {
  code: text("code").primaryKey(),          // pewawancara, hrd, superadmin, ...
  nama: text("nama").notNull(),
  kelompok: roleKelompok("kelompok").notNull(),
  modul: text("modul"),                     // null = umum; "sk" | "hr" | "konseling"
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const profileRole = pgTable("profile_role", {
  profileID: uuid("profile_id").notNull().references(() => profile.id, { onDelete: "cascade" }),
  roleCode: text("role_code").notNull().references(() => role.code, { onUpdate: "cascade" }),
  grantedBy: uuid("granted_by").references(() => profile.id, { onDelete: "set null" }),
  grantedAt: timestamp("granted_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.profileID, t.roleCode] }), index("profile_role_role_idx").on(t.roleCode)]);

/** Cabang SK tempat member bergabung (beda dengan departemen HR "SK"). */
export const skCabang = pgTable("sk_cabang", {
  id: uuid("id").primaryKey().defaultRandom(),
  kode: text("kode").notNull().unique(),    // gading | grand_wisata | athalia
  nama: text("nama").notNull(),
  lokasi: text("lokasi"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Notifikasi dalam aplikasi untuk semua modul. */
export const notification = pgTable("notification", {
  id: uuid("id").primaryKey().defaultRandom(),
  userID: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  modul: text("modul").notNull(),           // sk | hr | konseling
  message: text("message").notNull(),
  link: text("link"),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("notification_user_idx").on(t.userID, t.readAt)]);

/** Jejak perubahan data penting, satu tabel untuk semua modul. */
export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorID: uuid("actor_id"),                // profile/akun pelaku (tanpa FK agar log tidak ikut terhapus)
  modul: text("modul").notNull(),
  action: text("action").notNull(),
  entity: text("entity"),
  entityID: text("entity_id"),
  detail: jsonb("detail").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("audit_entity_idx").on(t.entity, t.entityID), index("audit_created_idx").on(t.createdAt)]);
