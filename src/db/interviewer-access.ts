import { and, eq, sql } from "drizzle-orm";
import { authAccount } from "./schema-auth";
import { profileRole } from "./schema-core";

export function interviewerAccess() {
  return and(eq(authAccount.active, true), sql`(${authAccount.roles} @> '["interviewer"]'::jsonb OR EXISTS (
    SELECT 1 FROM ${profileRole} WHERE profile_id=${authAccount.profileId} AND role_code='pewawancara'))`);
}
