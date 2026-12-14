import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../db";
import { family, group, profile, profileFamily, profileGroup, registrationSK, users } from "../db/schema";
import { daftarUlang, persembahan } from "../db/schema-admin";
import { periodeDari } from "./periode";
import { MemberIdentityIssue, provisionParents } from "./member-provisioning";
import { familyRosterCtes } from "../group-management/family-roster";
import { isKtbMembershipConflict, selectsMultipleKtb } from "./ktb-membership";
import { matchFamily } from "./sk-family-match";
import { isRegistrationTypeAllowed, readGroupIds } from "./sk-groups";
import type { DUChild, DUData, DUPerson } from "./daftar-ulang";

const tgl = (x?: string) => (x && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : null);

export async function activateRegistration(duId: string, actorId: string, reviewFamily: string, reviewedAt?: string) {
  const periode = periodeDari();
  const nominal = (x?: string) => { const n = parseInt(String(x ?? "").replace(/\D/g, ""), 10); return Number.isFinite(n) && n > 0 ? n : null; };
  let registrationId: string | undefined;
  return db.transaction(async tx => {
    // Serialize activations, including simultaneous registrations for the same new family.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(704327)`);
    const [du] = await tx.select().from(daftarUlang).where(eq(daftarUlang.id, duId)).for("update");
    if (!du?.data) return;
    const legacyAccess = reviewFamily === "provision-active";
    if (legacyAccess ? du.status !== "aktif" || !du.familyID : du.status !== "terisi") return;
    const [reg] = await tx.select().from(registrationSK).where(eq(registrationSK.id, du.registrationSKID)).for("update");
    if (reg?.status !== "diterima") return;
    registrationId = reg.id;
    const d = du.data as unknown as DUData;
    const issue = (code: string) => ({ registrationId: reg.id, issue: code });
    if (legacyAccess && du.familyID) {
      await provisionParents(tx, d, reg.id, du.familyID, true);
      return {registrationId: reg.id, issue: null};
    }
    if (reviewedAt !== undefined && reviewedAt !== (du.filledAt?.toISOString() ?? "")) {
      return issue("data-changed");
    }
    if (!d.suami || !d.istri || !Array.isArray(d.anak)) return issue("parent-data");
    const match = await matchFamily(tx, d);
    let familyId = match.automatic;
    if (reviewFamily.startsWith("auto:")) {
      if (reviewFamily.slice(5) !== match.automatic) return issue("review");
    } else if (match.review) {
      if (!reviewFamily) return issue("review");
      if (reviewFamily !== "new") {
        if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(reviewFamily)) return issue("review");
        const [selected] = await tx.select({id: family.id}).from(family).where(eq(family.id, reviewFamily));
        if (!selected) return issue("review");
        familyId = selected.id;
      }
    } else if (reviewFamily && reviewFamily !== (familyId ?? "new")) return issue("review");
    const existing = Boolean(familyId);
    const people = [d.suami, d.istri, ...d.anak].filter(person => person?.fullName?.trim());
    const selections = new Map<DUPerson | DUChild, string[]>();
    const targetGroups = new Set<string>();
    for (const person of people) {
      const selected = readGroupIds(person.groupIds);
      if (!selected) {
        return issue(person.groupIds == null || (Array.isArray(person.groupIds) && !person.groupIds.length) ? "groups-missing" : "group");
      }
      selections.set(person, selected);
      for (const id of selected) targetGroups.add(id);
    }
    if (!targetGroups.size) return issue("parent-data");
    const available = await tx.select({ id: group.id, typeId: group.groupTypeID }).from(group)
      .where(and(inArray(group.id, [...targetGroups]), eq(group.isActive, true))).orderBy(group.id).for("no key update");
    const types = new Map(available.map(g => [g.id, g.typeId]));
    for (const [person, ids] of selections) {
      const audience = person === d.suami || person === d.istri ? "parent" : "child";
      if (ids.some(id => !isRegistrationTypeAllowed(audience, types.get(id)))) return issue("group");
      if (selectsMultipleKtb(ids, types)) return issue("ktb-membership");
    }

    const previous = familyId ? await tx.select({ id: profile.id, name: profile.fullName, date: profile.birthday }).from(profileFamily)
      .innerJoin(profile, eq(profile.id, profileFamily.profileID)).where(and(eq(profileFamily.familyID, familyId),
        sql`lower(trim(${profileFamily.familyRoleName})) = 'anak'`)).for("share") : [];
    const normalize = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");
    const children: { person: DUChild; name: string; profileID?: string }[] = [];
    for (const child of d.anak.filter(person => person?.fullName?.trim())) {
      const name = normalize(child.fullName);
      const duplicate = children.some(c => c.name === name &&
        (c.person.birthDate === child.birthDate || !child.birthDate || !c.person.birthDate));
      const same = previous.filter(p => normalize(p.name || "") === name);
      if (duplicate || (same.length && (!child.birthDate || same.some(p => !p.date)))) return issue("child");
      const exact = same.filter(p => p.date === child.birthDate);
      if (exact.length > 1) return issue("child");
      children.push({ person: child, name, profileID: exact[0]?.id });
    }
    if (!familyId) {
      const [created] = await tx.insert(family).values({
        familyName: [d.suami.fullName, d.istri.fullName].filter(Boolean).join(" - "),
        familyAddress: d.address || null, marriageDate: tgl(d.marriageDate),
      }).returning({ id: family.id });
      familyId = created.id;
    }
    const resolved: { person: DUPerson | DUChild; profileID: string }[] =
      await provisionParents(tx, d, reg.id, familyId, existing);
    for (const { person: child, profileID } of children) {
      if (profileID) {
        resolved.push({ person: child, profileID });
        continue;
      }
      // A child's contact email can be a parent's. A child does not receive a login account.
      const email = (child.email || "").trim().toLowerCase();
      let userID: string | null = null;
      const [reserved] = email ? await tx.execute(sql`SELECT 1 FROM auth_account WHERE lower(trim(email))=${email}
        UNION ALL SELECT 1 FROM profile WHERE lower(trim(profile_email))=${email} LIMIT 1`) : [];
      if (email && !reserved) {
        const names = await tx.select({id:users.id}).from(users).where(sql`lower(trim(${users.email}))=${email}`);
        if (!names.length) userID = (await tx.insert(users).values({email}).returning({id:users.id}))[0].id;
        else if (names.length === 1) {
          const [claimed] = await tx.select({id:profile.id}).from(profile).where(eq(profile.userID,names[0].id));
          if (!claimed) userID = names[0].id;
        }
      }
      const [pr] = await tx.insert(profile).values({
        fullName: child.fullName, firstName: child.firstName || null, lastName: child.lastName || null, gender: child.gender || null,
        birthday: tgl(child.birthDate), agama: "Kristen", profileHP: child.hp || null, profileEmail: userID ? email : null,
        alamatRumah: d.address || null, gereja: d.gereja || null, isMember:true, isRoleChild:true, userID,
      }).returning({id:profile.id});
      await tx.insert(profileFamily).values({profileID:pr.id, familyID:familyId, familyRoleName:"Anak"});
      resolved.push({ person: child, profileID: pr.id });
      const pledge = nominal(child.persembahan);
      if (pledge) await tx.insert(persembahan).values({periode, profileID:pr.id, jumlahKomitmenPersembahan:pledge, status:"aktif"});
    }
    const memberships = resolved.flatMap(({ person, profileID }) => selections.get(person)!.map(groupID => ({
      profileID, groupID, isAnggota: true, status: "Aktif" as const,
    })));
    const saved = await tx.insert(profileGroup).values(memberships).onConflictDoUpdate({
      target: [profileGroup.profileID, profileGroup.groupID],
      set: { isAnggota: true },
      setWhere: eq(profileGroup.status, "Aktif"),
    }).returning({ id: profileGroup.id });
    // Only a separate membership decision can resume a paused, graduated or inactive membership.
    if (saved.length !== memberships.length) throw new MemberIdentityIssue(reg.id, "group-membership");
    const childSelections = resolved.filter(({person}) => person !== d.suami && person !== d.istri)
      .flatMap(({person, profileID}) => selections.get(person)!.map(groupId => sql`(${profileID}::uuid,${groupId}::uuid)`));
    if (childSelections.length) {
      // Resolve parents from verified links, including a known parent in an existing family.
      // Multiple siblings can share a parent and group. Only one row wins each conflict key.
      const [outcome] = await tx.execute<{ unresolved: boolean; blocked: boolean }>(sql`
        WITH ${sql.raw(familyRosterCtes)},
        selections(child_id,group_id) AS (VALUES ${sql.join(childSelections,sql`,`)}),
        chosen AS (
          SELECT s.child_id,s.group_id,c.family_id FROM selections s
          JOIN group_attendance_policy pol ON pol.group_id=s.group_id AND pol.track_companions
          LEFT JOIN family_children c ON c.child_id=s.child_id AND c.family_id=${familyId}
        ), expected AS (
          SELECT DISTINCT p.parent_id,c.group_id FROM chosen c JOIN family_parents p USING(family_id)
        ), pending AS (
          SELECT e.* FROM expected e LEFT JOIN profile_group pg ON pg.profile_id=e.parent_id AND pg.group_id=e.group_id
          WHERE pg.is_pendamping IS NOT TRUE OR pg.status<>'Aktif'
        ), saved AS (
          INSERT INTO profile_group(profile_id,group_id,is_pendamping,auto_companion,status)
          SELECT parent_id,group_id,true,true,'Aktif' FROM pending ORDER BY group_id,parent_id
          ON CONFLICT(profile_id,group_id) DO UPDATE SET is_pendamping=true,auto_companion=true
          WHERE profile_group.status='Aktif' AND profile_group.is_pendamping IS NOT TRUE
          RETURNING id
        )
        SELECT EXISTS(SELECT 1 FROM chosen WHERE family_id IS NULL) AS unresolved,
               (SELECT count(*) FROM saved)<>(SELECT count(*) FROM pending) AS blocked`);
      if (outcome.unresolved) throw new MemberIdentityIssue(reg.id, "family-companion");
      if (outcome.blocked) throw new MemberIdentityIssue(reg.id, "group-membership");
    }
    await tx.update(daftarUlang).set({ status: "aktif", familyID: familyId, activatedAt: new Date(), activatedBy: actorId }).where(eq(daftarUlang.id, du.id));
    return { registrationId: reg.id, issue: null };
  }).catch((error: unknown) => {
    if (registrationId && isKtbMembershipConflict(error)) return {registrationId, issue:"ktb-membership"};
    if (error instanceof MemberIdentityIssue) return {registrationId:error.registrationId, issue:error.issue};
    throw error;
  });
}
