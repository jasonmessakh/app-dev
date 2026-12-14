import type { DemoTransaction } from "./employees";
import { demoDomain, demoId, getDemoInitialPassword } from "./fixtures";
import { users, profile } from "../schema";
import { authAccount } from "../schema-auth";
import { profileRole } from "../schema-core";
import { hashPassword } from "../../lib/password";
import { portalToProfile } from "../../lib/portal-roles";

export const demoAdminEmail = `admin.demo@${demoDomain}`;

export async function insertDemoAdmin(tx: DemoTransaction) {
  const name = "Demo · Nadira Surya";
  const [user] = await tx.insert(users).values({ email: demoAdminEmail }).returning({ id: users.id });
  const [person] = await tx.insert(profile).values({
    fullName: name, profileEmail: demoAdminEmail, userID: user.id,
  }).returning({ id: profile.id });
  await tx.insert(authAccount).values({
    id: demoId("account", 1000), profileId: person.id, email: demoAdminEmail, name,
    roles: ["admin"], passwordHash: hashPassword(getDemoInitialPassword()), mustChangePassword: true,
  });
  await tx.insert(profileRole).values({ profileID: person.id, roleCode: portalToProfile.admin });
}
