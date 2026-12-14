import { hrAssignment, hrEmployee, hrReportingLine } from "../schema-hr";
import { authAccount } from "../schema-auth";
import { profileRole } from "../schema-core";
import { profile, users } from "../schema";
import { hashPassword } from "../../lib/password";
import { portalToProfile } from "../../lib/portal-roles";
import { demoDomain, demoId, employees, getDemoInitialPassword } from "./fixtures";
import type { db } from "../index";

export type DemoTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export async function insertEmployees(tx: DemoTransaction) {
  const directory = new Map<string, { employeeId: string; accountId: string; profileId: string }>();
  for (const [index, person] of employees.entries()) {
    const email = `${person.login}@${demoDomain}`;
    const name = `Demo · ${person.name}`;
    const [identity] = await tx.insert(users).values({ email }).returning({ id: users.id });
    const [p] = await tx.insert(profile).values({ fullName: name, profileEmail: email, userID: identity.id }).returning({ id: profile.id });
    const accountId = demoId("account", index + 1);
    const roles = person.portal ?? [];
    await tx.insert(authAccount).values({
      id: accountId, profileId: p.id, email, name, roles,
      passwordHash: hashPassword(getDemoInitialPassword()), mustChangePassword: true,
    });
    const codes = ["karyawan", ...(person.extra ?? []), ...roles.map(role => portalToProfile[role])];
    await tx.insert(profileRole).values(codes.map(roleCode => ({ profileID: p.id, roleCode })));
    const startsOn = "2025-01-02";
    const [employee] = await tx.insert(hrEmployee).values({
      profileID: p.id, code: `DEMO27-${String(index + 1).padStart(2, "0")}`, startsOn,
    }).returning({ id: hrEmployee.id });
    await tx.insert(hrAssignment).values({ employeeID: employee.id, departmentID: person.department, effectiveOn: startsOn });
    if (person.manager) {
      const manager = directory.get(person.manager);
      if (!manager) throw Error("Atasan demo belum tersedia.");
      await tx.insert(hrReportingLine).values({ employeeID: employee.id, managerID: manager.employeeId });
    }
    directory.set(person.login, { employeeId: employee.id, accountId, profileId: p.id });
  }
  return directory;
}
