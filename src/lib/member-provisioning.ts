import { eq, sql } from "drizzle-orm";
import { isDemoParentAccount } from "../db/demo/parent-access";
import { getDemoInitialPassword } from "../db/demo/fixtures";
import type { db } from "../db";
import { profile, profileFamily, users } from "../db/schema";
import { authAccount } from "../db/schema-auth";
import { profileRole } from "../db/schema-core";
import type { DUData, DUPerson } from "./daftar-ulang";
import { hashPassword } from "./password";
import { initialMemberPassword } from "./member-password";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Role = "Ayah" | "Ibu";
const norm = (text?: string | null) => (text || "").trim().toLowerCase();
const nameKey = (text?: string | null) => norm(text).replace(/\s+/g, " ");

export class MemberIdentityIssue extends Error {
  constructor(readonly registrationId: string, readonly issue: string) { super(issue); }
}

export async function provisionParents(tx: Tx, data: DUData, registrationId: string, familyId: string,
  existingFamily: boolean) {
  const parents = ([["Ayah", data.suami], ["Ibu", data.istri]] as [Role, DUPerson][])
    .filter(([,person]) => nameKey(person?.fullName));
  const reject = (issue: string): never => { throw new MemberIdentityIssue(registrationId, issue); };
  if (!parents.length) reject("parent-data");
  const emails = new Set<string>();
  const resolved: { person: DUPerson; profileID: string }[] = [];
  for (const [role, person] of parents) {
    const familyParents = existingFamily ? await tx.execute<{id: string, email: string | null}>(sql`
      SELECT p.id, coalesce(nullif(trim(a.email), ''), nullif(trim(p.profile_email), ''), u.email) AS email
      FROM profile_family pf JOIN profile p ON p.id=pf.profile_id
      LEFT JOIN auth_account a ON a.profile_id=p.id LEFT JOIN "user" u ON u.id=p.user_id
      WHERE pf.family_id=${familyId} AND lower(trim(pf.family_role_name))=${role.toLowerCase()}`) : [];
    if (existingFamily && familyParents.length !== 1) reject("identity");
    // Older daftar ulang forms may omit a known parent's email. Use the exact saved family role.
    const email = norm(person.email) || norm(familyParents[0]?.email);
    if (emails.has(email)) reject("shared-email");
    emails.add(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) reject("parent-data");
    // Same per-email lock as linkAccountProfile. The outer transaction also serializes SK activations.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${email},0))`);
    const accounts = await tx.select().from(authAccount)
      .where(sql`lower(trim(${authAccount.email}))=${email}`).for("update");
    const account = accounts[0];
    if (accounts.length > 1 || (account && (account.email !== email || nameKey(account.name) !== nameKey(person.fullName)))) reject("identity");
    if (account && !account.active) reject("inactive");

    // Establish agreement across independent identifiers, never join on display name alone.
    const emailProfiles = await tx.execute<{id: string}>(sql`
      SELECT p.id FROM profile p LEFT JOIN "user" u ON u.id=p.user_id
      WHERE lower(trim(p.profile_email))=${email} OR lower(trim(u.email))=${email}`);
    const candidateIds = new Set([account?.profileId, familyParents[0]?.id, ...emailProfiles.map(p => p.id)].filter((id): id is string => !!id));
    if (candidateIds.size > 1) reject("identity");
    const candidateId = [...candidateIds][0];
    const [prior] = candidateId ? await tx.select().from(profile).where(eq(profile.id,candidateId)).for("update") : [];
    if (prior && (prior.isRoleChild || nameKey(prior.fullName) !== nameKey(person.fullName) ||
        (norm(prior.profileEmail) && norm(prior.profileEmail) !== email) ||
        (prior.birthday && person.birthDate && prior.birthday !== person.birthDate))) reject("identity");
    if (prior) {
      const conflicting = await tx.execute(sql`SELECT 1 FROM auth_account WHERE profile_id=${prior.id} AND id IS DISTINCT FROM ${account?.id ?? null}::uuid
        UNION ALL SELECT 1 FROM profile_family WHERE profile_id=${prior.id} AND family_id IS DISTINCT FROM ${familyId}::uuid`);
      if (conflicting.length) reject("identity");
      if (account?.profileId !== prior.id) {
        const roles = await tx.execute(sql`SELECT 1 FROM profile_role WHERE profile_id=${prior.id} AND role_code<>'anggota'
          UNION ALL SELECT 1 FROM hr_employee WHERE profile_id=${prior.id}`);
        if (roles.length || prior.isRoleAdmin || prior.isRoleSuperAdmin || prior.isRoleHrd || prior.isRoleKaryawan ||
          prior.isRoleAtasan1 || prior.isRoleAtasan2 || prior.isRoleInterviewer || prior.isRoleFinance || prior.isRoleKonselor || prior.isRoleKonselorAdmin) reject("identity");
      }
    }

    if (!account && !prior && initialMemberPassword(person.birthDate || "")) {
      // An apparent repeat registration with a different email needs a human identity check.
      const duplicate = await tx.execute(sql`SELECT 1 FROM profile
        WHERE lower(regexp_replace(trim(full_name), '[[:space:]]+', ' ', 'g'))=${nameKey(person.fullName)}
          AND birthday=${person.birthDate}::date AND is_role_child IS NOT TRUE LIMIT 1`);
      if (duplicate.length) reject("identity");
    }
    const birthday = prior?.birthday || person.birthDate || "";
    // DOB is used only to generate a new account. Existing credentials are never reset.
    const formattedBirthday = initialMemberPassword(birthday);
    if (!account && !formattedBirthday) reject("parent-data");

    const identities = await tx.select({id: users.id, email: users.email}).from(users)
      .where(sql`lower(trim(${users.email}))=${email} OR ${users.id}=${prior?.userID ?? null}::uuid`).for("update");
    if (identities.length > 1 || (identities[0] && norm(identities[0].email) !== email)) reject("identity");
    const userId = identities[0]?.id ?? (await tx.insert(users).values({email}).returning({id:users.id}))[0].id;
    const [otherProfile] = await tx.execute(sql`SELECT 1 FROM profile WHERE user_id=${userId} AND id IS DISTINCT FROM ${candidateId ?? null}::uuid`);
    if (otherProfile) reject("identity");

    let profileId: string;
    if (prior) {
      profileId = prior.id;
      await tx.update(profile).set({isMember:true, userID:userId, profileEmail: prior.profileEmail || email,
        birthday: prior.birthday || (formattedBirthday ? birthday : null)}).where(eq(profile.id, prior.id));
    } else {
      const [created] = await tx.insert(profile).values({fullName: person.fullName, firstName: person.firstName || null,
        lastName: person.lastName || null, gender: role === "Ayah" ? "Laki-laki" : "Perempuan",
        birthday: formattedBirthday ? birthday : null, profileHP: person.hp || null, profileEmail: email,
        agama: person.religion || null, relationshipStatus: "Menikah", alamatRumah: data.address || null,
        gereja: data.gereja || null, pelayanan: person.pelayanan || null, alatMusik: person.alatMusik || null,
        isMember:true, isRoleChild:false, userID:userId}).returning({id:profile.id});
      profileId = created.id;
    }
    await tx.insert(profileFamily).values({profileID:profileId, familyID:familyId, familyRoleName:role}).onConflictDoNothing();
    await tx.insert(profileRole).values({profileID:profileId,roleCode:"anggota"}).onConflictDoNothing();
    if (account) {
      if (!account.profileId) await tx.update(authAccount).set({profileId}).where(eq(authAccount.id,account.id));
    } else {
      const password = await isDemoParentAccount(tx, registrationId, email) ? getDemoInitialPassword() : formattedBirthday!;
      const inserted = await tx.insert(authAccount).values({email, name: person.fullName, phone:person.hp || null, profileId,
        roles:["anggota"], passwordHash:hashPassword(password), mustChangePassword:true}).onConflictDoNothing().returning({id:authAccount.id});
      if (!inserted.length) reject("retry");
    }
    resolved.push({ person, profileID: profileId });
  }
  return resolved;
}
