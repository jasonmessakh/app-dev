import { and, eq } from "drizzle-orm";
import { loadForm, saveResponse } from "../../lib/forms-db";
import { registrationSteps } from "../../forms/registration-steps";
import { opts, type FormDef } from "../../forms/types";
import { parseForm } from "../../lib/form-parse";
import { prefillDU, type DUData } from "../../lib/daftar-ulang";
import { matchFamily } from "../../lib/sk-family-match";
import { family, profile, profileFamily, registrationSK, registrationSKChildren, registrationSKParents,
  registrationSKReference, setting, visiMisi } from "../schema";
import { daftarUlang, attendanceRecord, attendanceSession } from "../schema-admin";
import { formResponse } from "../schema-forms";
import { interviewSchedule } from "../schema-auth";
import { cases, demoDomain, demoGroupIds, demoId } from "./fixtures";
import type { DemoTransaction, insertEmployees } from "./employees";

type AccountDirectory = Awaited<ReturnType<typeof insertEmployees>>;
type Answers = Record<string, string | string[]>;
type ActiveForm = Awaited<ReturnType<typeof loadForm>>;
const vmSubmitted = new Date("2027-01-05T03:00:00Z");
const church = "Jemaat Bukit Percontohan";
const marriage = "2018-06-02";
const demoDate = (day: number) => new Date(Date.UTC(2027, 1, day, 3));

// Gunakan opsi master yang berlaku dan parser yang sama dengan formulir publik.
function answers(def: FormDef, supplied: Answers, fillChoices = false): Answers {
  const fd = new FormData();
  for (const field of def.sections.flatMap(section => section.fields)) {
    if (field.showIf && fd.get(field.showIf.name) !== field.showIf.equals) continue;
    const choices = opts(field).map(option => option.value);
    const value = supplied[field.name] ?? (fillChoices && field.required ? choices[0] : undefined);
    if (value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      if (choices.length && !choices.includes(item)) throw Error(`Pilihan demo tidak cocok: ${def.id}/${field.name}`);
      fd.append(field.name, item);
    }
  }
  const parsed = parseForm(def, fd);
  if (!parsed.ok) throw Error(`Periksa data ${def.id}: ${Object.keys(parsed.errors).join(", ")}`);
  return Object.fromEntries(Object.entries(parsed.values).filter(([, v]) =>
    (typeof v === "string" && v !== "") || (Array.isArray(v) && v.length))) as Answers;
}
async function record(tx: DemoTransaction, form: ActiveForm, type: "visi_misi" | "registration_sk" | "parents" | "reference",
  subjectId: string, values: Answers) {
  await saveResponse(tx, { formCode: form.def.id, ...form, subjectType: type, subjectId, values });
  const submittedAt = type === "visi_misi" ? vmSubmitted : demoDate(type === "registration_sk" ? 1 : 3);
  await tx.update(formResponse).set({ submittedAt }).where(and(eq(formResponse.subjectType, type), eq(formResponse.subjectId, subjectId)));
}

async function prepareReturningFamily(tx: DemoTransaction, data: DUData, sibling: string) {
  const [f] = await tx.insert(family).values({ familyName: `${data.suami.fullName} - ${data.istri.fullName}`,
    marriageDate: marriage, familyAddress: data.address }).returning();
  const members = [
    { name: data.suami.fullName, email: data.suami.email, hp: data.suami.hp, birth: data.suami.birthDate, role: "Ayah" },
    { name: data.istri.fullName, email: data.istri.email, hp: data.istri.hp, birth: data.istri.birthDate, role: "Ibu" },
    { name: sibling, email: null, hp: null, birth: "2019-05-18", role: "Anak" },
  ];
  for (const m of members) {
    const [p] = await tx.insert(profile).values({ fullName: m.name, profileEmail: m.email, profileHP: m.hp,
      birthday: m.birth, isMember: true, isRoleChild: m.role === "Anak" }).returning({ id: profile.id });
    await tx.insert(profileFamily).values({ familyID: f.id, profileID: p.id, familyRoleName: m.role });
  }
  const match = await matchFamily(tx, data);
  if (match.automatic !== f.id) throw Error("Kasus anak kedua memerlukan satu keluarga demo yang cocok.");
}

export async function insertRegistrations(tx: DemoTransaction, directory: AccountDirectory) {
  const [vmForm, regForm, individualForm, refForm] = await Promise.all(
    ["visi-misi", "pendaftaran", "individu", "referensi"].map(loadForm));
  if ([vmForm, regForm, individualForm, refForm].some(f => !f.versionId)) throw Error("Jalankan db:deploy untuk menyiapkan Form Builder.");
  const settings = await tx.select().from(setting).where(eq(setting.isActive, true)).orderBy(setting.sorting, setting.id);
  const period = settings.find(s => s.category === "periode_sk" && s.value === "2027");
  if (!period) throw Error("Periode SK 2027 belum tersedia.");
  const interviewer = directory.get("bayu")!;
  const bpe = directory.get("tia")!;
  for (const [index, [father, mother, child, story]] of cases.entries()) {
    const n = index + 1;
    const regId = demoId("registration", n);
    const tag = String(n).padStart(2, "0");
    const phone = (offset: number) => `120255501${String(index * 4 + offset).padStart(2, "0")}`;
    const email = (role: string) => `sk${tag}.${role}@${demoDomain}`;
    const address = `Jalan Simulasi Blok ${tag}, Kota Percontohan 10000`;
    const birth = `202${2 + index % 3}-04-${tag}`;
    const gender = n % 2 ? "Perempuan" : "Laki-laki";
    const sk = settings.find(s => s.category === "pilihan_sk" && s.value === ["gading", "grand_wisata", "athalia"][index % 3]);
    const schedules = settings.filter(s => s.category === "visi_misi_jadwal");
    const schedule = schedules[index % schedules.length];
    if (!sk || !schedule) throw Error("Cabang atau jadwal Visi Misi demo belum tersedia.");
    const status = n === 1 ? "ditunda" : n === 2 ? "tidak_lanjut" : n === 8 ? "ditolak" : n >= 9 ? "diterima" : "diajukan";
    const lanjut = n > 2;
    const decision = n === 1 ? "menunda pendaftaran" : n === 2 ? "tidak lanjut pendaftaran" : "lanjutkan proses pendaftaran";
    const sibling = n === 10 ? "Rena Aditya" : n === 9 ? "Tania Mahesa" : "Ayu Anggita";
    const hasSibling = n === 6 || n === 9 || n === 10;
    const common = { alamatLengkap: address, namaAyah: father, namaIbu: mother, waAyah: phone(0), waIbu: phone(1),
      emailAyah: email("ayah"), emailIbu: email("ibu"), tglLahirAyah: "1989-02-16", tglLahirIbu: "1991-04-01",
      tglAnniversary: marriage, namaAnak: child, tglLahirAnak: birth, pilihSKID: sk.id, jadwalVisiMisiID: schedule.id,
      alasan: "Kami ingin belajar mendampingi anak dalam rutinitas keluarga.", beribadahDi: church,
      ...(hasSibling ? { namaKakak1: sibling, tglLahirKakak1: "2019-05-18" } : {}),
    };
    const [vm] = await tx.insert(visiMisi).values({ ...common, createdAt: vmSubmitted,
      status: lanjut ? "lanjut" : "stop", registrationSKID: regId }).returning();
    await record(tx, vmForm, "visi_misi", vm.id, answers(vmForm.def, common));
    const basic = { fullNameHusband: father, fullNameWife: mother, hpHusband: phone(0), hpWife: phone(1) };
    const full = { marriageDate: marriage, address, fillFormIs: "Suami dan Istri", knowSKfrom: "Website Eunike",
      husbandAddressWorkDailyActivities: "Bekerja di kantor pada hari kerja.", wifeAddressWorkDailyActivities: "Mengajar pada pagi hari.",
      hopes: "Membangun kebiasaan belajar bersama di rumah.", difficultiesChallenges: "Membagi waktu dengan jadwal kerja.", payment: "Belum" };
    await tx.insert(registrationSK).values({ ...basic, ...(lanjut ? full : {}), id: regId, visiMisiID: vm.id,
      createdAt: demoDate(1), status, periode: period.label, pilihSK: sk.label, visiMisi: lanjut ? schedule.label : null, isMember: n === 10 });
    const form = { ...regForm, def: registrationSteps(regForm.def, decision) };
    const registration: Answers = { ...basic, periode: period.id, pilihSK: sk.id, keputusan: decision,
      isMember: n === 10 ? "Iya, saya mendaftar untuk anak yang lain" : "Tidak, saya baru mendaftar" };
    if (lanjut) {
      Object.assign(registration, full, { visiMisi: schedule.id, anak1Nama: child, anak1Lahir: birth, anak1Gender: gender, anak1Daftar: "Ya" });
      const kids: (typeof registrationSKChildren.$inferInsert)[] = [{ fullNameChild: child, birthday: birth, gender, isRegister: true }];
      if (hasSibling) {
        Object.assign(registration, { anak2Nama: sibling, anak2Lahir: "2019-05-18", anak2Gender: "Perempuan", anak2Daftar: n === 9 ? "Ya" : "Tidak" });
        kids.push({ fullNameChild: sibling, birthday: "2019-05-18", gender: "Perempuan", isRegister: n === 9 });
      }
      await tx.insert(registrationSKChildren).values(kids.map((k, i) => ({ ...k, noChild: i+1, createdAt: demoDate(1), registrationSKID: regId })));
      for (const [i, person] of [father, mother].entries()) {
        const filled = n >= 5 || (n === 4 && i === 0);
        const birthday = i ? common.tglLahirIbu : common.tglLahirAyah;
        const contact = i ? common.emailIbu : common.emailAyah;
        const values = filled ? answers(individualForm.def, { email: contact, birthday, gerejaRutin: church,
          alasanMenjadiPengikut: "Mengenal iman sejak belajar bersama keluarga.", yesusAdalah: "Juruselamat dan teladan bagi keluarga.",
          usiaMenikah: i ? "27" : "29", usiaSaatAnakLahir: String(Number(birth.slice(0,4)) - Number(birthday.slice(0,4))),
          caraPenyelesaian: "Kami mendengarkan satu sama lain sebelum membuat keputusan.",
          seharusnyaMengajarIman: "Ayah dan ibu bersama-sama." }, true) : null;
        const [p] = await tx.insert(registrationSKParents).values({ createdAt: demoDate(1), registrationSKID: regId, parentsRole: i ? "istri" : "suami",
          fullNameParents: person, hpParents: phone(i), emailParents: filled ? contact : null, birthdayParents: filled ? birthday : null,
          isFill: filled, answers: values }).returning({ id: registrationSKParents.id });
        if (values) await record(tx, individualForm, "parents", p.id, values);
      }
      for (const [i, relationship] of ["Rekan Kerja", "Rekan Pelayanan"].entries()) {
        const name = `${i ? "Yosef" : "Anita"} ${father.split(" ")[1]} (Demo)`;
        const key = `ref${i+1}`;
        Object.assign(registration, { [key+"Nama"]: name, [key+"Hp"]: phone(2+i), [key+"Email"]: email(key), [key+"Hubungan"]: relationship });
        const filled = n >= 5 || (n === 4 && i === 0);
        const values = filled ? answers(refForm.def, { namaAnda: name, hubungan: "Rekan", pekerjaan: i ? "Rohaniwan" : "Karyawan",
          pendidikan: "S1", umur: String(36+i), mengenalDi: i ? "Kegiatan jemaat" : "Tempat kerja",
          konflikSerius: "Tidak tahu", alasanRekomendasi: "Keluarga aktif berkomunikasi tentang kebutuhan pendampingan anak." }, true) : null;
        const [ref] = await tx.insert(registrationSKReference).values({ createdAt: demoDate(1), registrationSKID: regId, noReference: i+1,
          fullNameReference: name, emailReference: email(key), hpReference: phone(2+i), relationshipReference: relationship, isFill: filled, answers: values }).returning({ id: registrationSKReference.id });
        if (values) await record(tx, refForm, "reference", ref.id, values);
      }
    }
    await record(tx, form, "registration_sk", regId, answers(form.def, registration));
    if (n < 5) continue;
    const iv = { createdAt: demoDate(3), registrationSKID: regId, interviewerId: interviewer.accountId, interviewerProfileId: interviewer.profileId };
    if (n === 6) await tx.insert(interviewSchedule).values({ ...iv, mode: "onsite", scheduledAt: demoDate(5), status: "batal", location: "Aula simulasi" });
    await tx.insert(interviewSchedule).values({ ...iv, scheduledAt: demoDate(n < 7 ? 15 : 5), mode: n === 6 ? "online" : "onsite",
      location: n === 6 ? null : "Aula simulasi", status: n < 7 ? "terjadwal" : "selesai", notes: n < 7 ? null : story,
      recommendation: n < 7 ? null : n === 7 ? "dipertimbangkan" : n === 8 ? "tidak_direkomendasikan" : "direkomendasikan" });
    if (n === 9) await tx.insert(daftarUlang).values({ createdAt: demoDate(6), registrationSKID: regId, data: await prefillDU(regId, tx) });
    if (n === 10) {
      const person = (name: string, hp: string, contact: string, birthDate: string) => ({
        fullName: name, firstName: name.split(" ")[0], lastName: name.split(" ")[1], hp, email: contact,
        birthDate, religion: "Kristen", pelayanan: "", alatMusik: "",
      });
      const data: DUData = { address, marriageDate: marriage, gereja: church,
        suami: { ...person(father, phone(0), common.emailAyah, common.tglLahirAyah), groupIds: [demoGroupIds.kbkKg, demoGroupIds.turraOrtu] },
        istri: { ...person(mother, phone(1), common.emailIbu, common.tglLahirIbu), groupIds: [demoGroupIds.kbkAthalia] },
        anak: [{ fullName: child, firstName: "Raka", lastName: "Aditya", gender, birthDate: birth, hp: "", email: "", persembahan: "25000", groupIds: [demoGroupIds.skYusuf] }] };
      await prepareReturningFamily(tx, data, sibling);
      await tx.insert(daftarUlang).values({ createdAt: demoDate(6), registrationSKID: regId, data, isFill: true, status: "terisi", filledAt: demoDate(7) });
    }
  }
  await insertCandidateAttendance(tx, bpe.accountId);
}

async function insertCandidateAttendance(tx: DemoTransaction, recorderId: string) {
  const topics = [
    "Orientasi orang tua", "Rutinitas pagi anak", "Komunikasi orang tua dan anak",
    "Pendampingan belajar", "Diskusi kelompok orang tua", "Belajar lewat permainan",
    "Mengelola emosi anak", "Refleksi keluarga", "Konsultasi kelompok", "Evaluasi pendampingan",
  ];
  // Hanya pendaftaran berstatus diajukan atau diterima yang tampil di roster calon SK.
  const registrations = [3, 4, 5, 6, 7, 9, 10];
  for (const [index, topic] of topics.entries()) {
    const startsAt = demoDate(6 + index * 7);
    const [session] = await tx.insert(attendanceSession).values({
      title: `Demo 2027 · ${topic}`,
      location: index % 2 ? "Ruang keluarga" : "Aula pertemuan",
      createdAt: demoDate(2), startsAt,
    }).returning({ id: attendanceSession.id });
    // Tujuh roster lengkap, satu sedang dicatat, dua sesi untuk latihan pencatatan awal.
    const count = index < 7 ? registrations.length : index === 7 ? 3 : 0;
    if (count) await tx.insert(attendanceRecord).values(registrations.slice(0, count).map((number, slot) => ({
      sessionId: session.id,
      registrationSKID: demoId("registration", number),
      hadir: (index + slot) % 6 !== 0,
      recordedBy: recorderId,
      recordedAt: new Date(startsAt.getTime() + 30 * 60_000),
    })));
  }
}
