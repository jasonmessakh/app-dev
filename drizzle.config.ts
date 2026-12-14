import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: [
    "./src/db/schema.ts", "./src/db/schema-forms.ts", "./src/db/schema-auth.ts", "./src/db/schema-admin.ts",
    "./src/db/schema-core.ts", "./src/db/schema-hr.ts",
  ],
  migrations: { schema: "drizzle_eunike", table: "__drizzle_migrations" },
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
