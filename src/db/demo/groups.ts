import { and, eq, inArray } from "drizzle-orm";
import { hashPassword } from "../../lib/password";
import { absensi, absensiAlasan, absensiSesi, family, group, profile, profileFamily, profileGroup, users } from "../schema";
import { authAccount } from "../schema-auth";
import { profileRole } from "../schema-core";
import type { DemoTransaction } from "./employees";
import { demoDomain, demoGroupIds, getDemoInitialPassword } from "./fixtures";

const groupIds = [
  demoGroupIds.skYusuf, "04309952-e54c-446d-9cc5-7b5449e73548",
  demoGroupIds.kbkKg, demoGroupIds.kbkAthalia, demoGroupIds.turraOrtu,
];

interface Household {
  father: string;
  mother: string;
  child: string;
  childGender: "Perempuan" | "Laki-laki";
}

const households: Household[] = [
  { father: "Yuda Hariono", mother: "Nadia Kesuma", child: "Alea Hariono", childGender: "Perempuan" },
  { father: "Abel Sudjana", mother: "Ranti Anindita", child: "Davin Sudjana", childGender: "Laki-laki" },
  { father: "Haris Maharta", mother: "Puspa Anggraini", child: "Nia Maharta", childGender: "Perempuan" },
  { father: "Leon Hakim", mother: "Melati Budiman", child: "Natan Hakim", childGender: "Laki-laki" },
  { father: "Ezra Rakata", mother: "Talia Kumara", child: "Mika Rakata", childGender: "Laki-laki" },
  { father: "Agus Prabaswara", mother: "Rini Darmawati", child: "Vania Prabaswara", childGender: "Perempuan" },
  { father: "Erik Hartanto", mother: "Putri Mayangsari", child: "Emil Hartanto", childGender: "Laki-laki" },
  { father: "Hugo Purnaya", mother: "Mita Gunarti", child: "Kirana Purnaya", childGender: "Perempuan" },
  { father: "Bram Julianto", mother: "Ester Laras", child: "Yesa Julianto", childGender: "Laki-laki" },
  { father: "Theo Suheri", mother: "Ratih Wulani", child: "Indi Suheri", childGender: "Perempuan" },
];

const officerRoles: readonly string[] = ["Ayah", "Ibu", "Ibu", "Ayah", "Ibu"];
type Participant = { id: string; name: string };

function numberedId(prefix: string, n: number) {
  return `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

export async function insertDemoGroups(tx: DemoTransaction) {
  const active = await tx.select({ id: group.id }).from(group)
    .where(and(inArray(group.id, groupIds), eq(group.isActive, true)));
  if (active.length !== groupIds.length) throw Error("Lima grup latihan harus aktif pada master.");
  const [reason] = await tx.select().from(absensiAlasan)
    .where(eq(absensiAlasan.aktif, true)).orderBy(absensiAlasan.urutan, absensiAlasan.id).limit(1);

  const teams: { officer?: Participant; members: Participant[] }[] = groupIds.map(() => ({ members: [] }));
  for (const [index, household] of households.entries()) {
    const tag = String(index + 1).padStart(2, "0");
    const familyId = numberedId("de422027", index + 1);
    const address = `Jalan Kebun Simulasi No. ${12 + 3 * index}, Kota Percontohan`;
    const dateSuffix = `${tag}-${String(index + 11)}`;
    await tx.insert(family).values({
      id: familyId, familyName: `${household.father} - ${household.mother}`,
      familyAddress: address, marriageDate: `201${index % 6}-${dateSuffix}`,
    });
    for (const role of ["Ayah", "Ibu", "Anak"] as const) {
      const child = role === "Anak";
      const father = role === "Ayah";
      const fullName = child ? household.child : father ? household.father : household.mother;
      const [firstName, lastName] = fullName.split(" ");
      const email = child ? null : `keluarga${tag}.${role.toLowerCase()}@${demoDomain}`;
      const [identity] = email ? await tx.insert(users).values({ email }).returning({ id: users.id }) : [];
      const year = child ? 2017 + index % 4 : (father ? 1983 : 1986) + index % 5;
      const [p] = await tx.insert(profile).values({
        fullName, firstName, lastName, profileEmail: email, userID: identity?.id, isMember: true, isRoleChild: child,
        birthday: `${year}-${dateSuffix}`, gender: child ? household.childGender : father ? "Laki-laki" : "Perempuan",
        alamatRumah: address, relationshipStatus: child ? null : "Menikah",
      }).returning({ id: profile.id });
      await tx.insert(profileFamily).values({ profileID: p.id, familyID: familyId, familyRoleName: role });

      // Lima orang tua memimpin satu grup masing-masing. Semua anak memiliki kursi peserta sendiri.
      const officer = role === officerRoles[index];
      let teamIndex = officer ? index : 2;
      if (child) teamIndex = index < 5 ? 0 : 1;
      if (!child && index >= 5) teamIndex = father ? 3 : 4;
      const participant = { id: p.id, name: fullName };
      if (officer) teams[teamIndex].officer = participant;
      else teams[teamIndex].members.push(participant);
      await tx.insert(profileGroup).values({
        profileID: p.id, groupID: groupIds[teamIndex], isPengurus: officer, isAnggota: !officer, status: "Aktif",
      });
      const roleCodes = child ? ["anggota", "anak"] : officer ? ["anggota", "pengurus_group"] : ["anggota"];
      await tx.insert(profileRole).values(roleCodes.map(roleCode => ({ profileID: p.id, roleCode })));
      if (email) await tx.insert(authAccount).values({
        profileId: p.id, name: fullName, email, roles: ["anggota"],
        passwordHash: hashPassword(getDemoInitialPassword()), mustChangePassword: true,
      });
    }
  }

  for (const [i, team] of teams.entries()) {
    const officer = team.officer;
    if (!officer || team.members.length !== 5) throw Error("Penugasan latihan grup belum lengkap.");
    for (const [week, date] of ["2027-01-16", "2027-01-23"].entries()) {
      const sessionId = numberedId("de432027", i * 2 + week + 1);
      const extra = i === 4 && week === 1;
      const sessionStart = new Date(`${date}T02:00:00Z`);
      await tx.insert(absensiSesi).values({
        id: sessionId, groupId: groupIds[i], dibuatOlehProfileId: officer.id, tanggalWib: date,
        sesiKeHariIni: 1, dihitung: !extra, nama: extra ? "Temu keluarga" : `Pertemuan rutin ${week + 1}`,
        createdAt: sessionStart,
      });
      await tx.insert(absensi).values(team.members.map((member, seat) => {
        const pending = i === 3 && week === 1 && seat >= 3;
        const present = pending ? null : (i + week + seat) % 5 !== 0;
        const absenceReason = present === false ? reason : undefined;
        return {
          sesiId: sessionId, profileId: member.id, namaPeserta: member.name, isMasuk: present,
          alasanId: absenceReason?.id, alasanLabel: absenceReason?.label,
          dicatatOlehProfileId: pending ? null : officer.id, version: pending ? 0 : 1, createdAt: sessionStart,
          updatedAt: pending ? sessionStart : new Date(sessionStart.getTime() + 30 * 60 * 1000),
        };
      }));
    }
  }
}
