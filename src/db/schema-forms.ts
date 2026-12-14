import { boolean, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

/** Daftar form: visi-misi, pendaftaran, individu, referensi, ... */
export const form = pgTable("form", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  intro: text("intro"),
  activeVersionId: uuid("active_version_id"),
  createdAt: createdAt(),
});

/** Setiap perubahan pertanyaan = versi baru; versi lama tetap utuh. */
export const formVersion = pgTable("form_version", {
  id: uuid("id").primaryKey().defaultRandom(),
  formId: uuid("form_id").notNull().references(() => form.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  isPublished: boolean("is_published").default(false).notNull(),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("form_version_uq").on(t.formId, t.version)]);

export const formSection = pgTable("form_section", {
  id: uuid("id").primaryKey().defaultRandom(),
  versionId: uuid("version_id").notNull().references(() => formVersion.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  sorting: integer("sorting").default(0).notNull(),
});

export const formQuestion = pgTable("form_question", {
  id: uuid("id").primaryKey().defaultRandom(),
  versionId: uuid("version_id").notNull().references(() => formVersion.id, { onDelete: "cascade" }),
  sectionId: uuid("section_id").notNull().references(() => formSection.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  label: text("label").notNull(),
  type: text("type").notNull(), // text|textarea|date|tel|email|number|radio|checkbox|select|file
  help: text("help"),
  options: jsonb("options").$type<string[]>(),
  optionsFrom: text("options_from"), // kategori tabel setting
  required: boolean("required").default(false).notNull(),
  showIf: jsonb("show_if").$type<{ name: string; equals: string }>(),
  sorting: integer("sorting").default(0).notNull(),
  isLocked: boolean("is_locked").default(false).notNull(), // pertanyaan inti: label boleh diubah, tidak bisa dihapus
  coreColumn: text("core_column"), // kolom tabel inti yang diisi pertanyaan ini
  isActive: boolean("is_active").default(true).notNull(),
}, (t) => [uniqueIndex("form_question_key_uq").on(t.versionId, t.key)]);

/** Satu kiriman form. subjectType: visi_misi | registration_sk | parents | reference */
export const formResponse = pgTable("form_response", {
  id: uuid("id").primaryKey().defaultRandom(),
  formCode: text("form_code").notNull(),
  versionId: uuid("version_id").notNull().references(() => formVersion.id),
  subjectType: text("subject_type").notNull(),
  subjectId: uuid("subject_id").notNull(),
  submittedAt: createdAt(),
});

export const formAnswer = pgTable("form_answer", {
  id: uuid("id").primaryKey().defaultRandom(),
  responseId: uuid("response_id").notNull().references(() => formResponse.id, { onDelete: "cascade" }),
  questionId: uuid("question_id").notNull().references(() => formQuestion.id),
  key: text("key").notNull(),
  value: jsonb("value").$type<string | string[]>(),
}, (t) => [uniqueIndex("form_answer_uq").on(t.responseId, t.questionId)]);
