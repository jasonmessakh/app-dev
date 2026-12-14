import assert from "node:assert/strict";
import test from "node:test";
import JSZip from "jszip";
import { memberStanding, semesterMatrix, semesterReport, type Entry, type Meeting } from "../../src/member-attendance/report";
import { semesterWorkbook } from "../../src/member-attendance/report-xlsx";

const entry = (name: string, present: boolean | null): Entry => ({ name, profileId: name, present, note: null, reason: null });
const meeting = (seq: number, entries: Entry[]): Meeting => ({ id: String(seq), date: "2026-12-08", sequence: seq, title: null, entries });

test("batas klasifikasi memakai pecahan asli dan nilai 60% termasuk Aman", () => {
  assert.equal(memberStanding(3, 5, false).label, "Aman");
  assert.equal(memberStanding(599, 1000, false).label, "Perlu tindak lanjut");
  assert.equal(memberStanding(0, 1, false).label, "Perlu tindak lanjut");
  assert.equal(memberStanding(1, 1, false).label, "Aman");
});

test("anggota baru, peserta pindah grup, dan sesi parsial mengikuti daftar peserta tersimpan", () => {
  const matrix = semesterMatrix([
    meeting(1, [entry("Raka", false)]),
    meeting(2, [entry("Raka", true), entry("Rani", true)]),
    meeting(3, [entry("Rani", true), entry("Budi", null)]),
  ]);
  assert.equal(matrix.incompleteCount, 1);
  const raka = matrix.members.find(m => m.id === "Raka")!;
  assert.equal(raka.ratio, 0.5);
  assert.deepEqual(raka.cells, ["Tidak hadir", "Hadir", "Di luar daftar"]);
  const rani = matrix.members.find(m => m.id === "Rani")!;
  assert.equal(rani.eligible, 2);
  assert.equal(rani.ratio, null);
  assert.equal(rani.label, "Belum lengkap");
  assert.equal(matrix.columns[2].pending, 1);
  assert.equal(matrix.columns[2].attended, 1);
  assert.equal(matrix.members.find(m => m.id === "Budi")!.cells[2], "Belum dicatat");
});

test("ekspor menggunakan angka persentase, nama literal dan kolom setelah Z", async () => {
  const matrix = semesterMatrix(Array.from({ length: 28 }, (_, i) => meeting(i + 1, [entry("=A1<&", true)])));
  const zip = await JSZip.loadAsync(await semesterWorkbook(matrix, "Turra", "2026-S2"));
  const sheet = await zip.file("xl/worksheets/sheet1.xml")!.async("string");
  assert.match(sheet, /r="AC3".*?P28<\/t>/);
  assert.match(sheet, /r="AF4" s="1"><v>1<\/v>/);
  assert.match(sheet, /r="A4" s="0" t="inlineStr".*?=A1&lt;&amp;/);
  assert.doesNotMatch(sheet, /<f>/);
  assert.match(sheet, /state="frozen"/);
});

test("semester campuran menjaga nomor pertemuan, keluarga, guru rangkap, kunjungan, dan penyebut tiap kategori", async () => {
  const policy = { typeId: "balita", version: 1, childClass: true, trackCompanions: true, includeOfficers: true, splitOfficers: true };
  const family: Meeting = {
    ...meeting(2, [
      { ...entry("Anak satu", true), kind: "child", familyId: "f1" },
      { ...entry("Anak dua", false), kind: "child", familyId: "f1" },
      { ...entry("Anak tiga", true), kind: "child", familyId: "f2" },
      { ...entry("Ayah guru", true), kind: "teacher" },
      { ...entry("Ibu", null), kind: "companion" },
    ]), policy, familyLinks: ["Anak satu", "Anak dua"].flatMap(childProfileId => [
      { childProfileId, companionProfileId: "Ayah guru", role: "Ayah" as const },
      { childProfileId, companionProfileId: "Ibu", role: "Ibu" as const },
    ]), guests: [{ childProfileId: "Anak tiga", name: "=Nama <tamu>" }],
  };
  const newer: Meeting = {
    ...meeting(3, [{ ...entry("Anak satu", true), kind: "child" }]),
    policy: { ...policy, typeId: "anak-besar", trackCompanions: false },
  };
  const adult: Meeting = {
    ...meeting(4, [{ ...entry("Ayah guru", true), kind: "member" }]),
    policy: { ...policy, typeId: "dewasa", childClass: false, trackCompanions: false, splitOfficers: false },
  };
  const report = semesterReport([meeting(1, [entry("Lama", true)]), family, newer, adult]);
  const section = (key: string) => report.sections.find(s => s.key === key)!.matrix;
  assert.deepEqual(report.sections.map(s => s.key), ["legacy", "child", "teacher", "companion", "member"]);
  assert.deepEqual(section("child").columns.map(c => c.number), [2, 3]);
  assert.deepEqual(section("legacy").members.map(p => [p.name, p.eligible]), [["Lama", 1]]);
  assert.equal(section("child").members.find(p => p.name === "Anak satu")!.ratio, 1);
  assert.equal(section("child").members.find(p => p.name === "Anak dua")!.ratio, 0);
  assert.equal(section("teacher").members.length, 1);
  assert.equal(section("teacher").columns[0].attended, 1);
  assert.equal(section("companion").columns[0].pending, 1);
  assert.equal(section("member").columns[0].total, 1);
  assert.equal(report.families.length, 3);
  assert.equal(report.families.filter(row => row.parents.some(p => p.name === "Ayah guru")).length, 2);
  assert.deepEqual(report.families.filter(row => row.guest).map(row => [row.child, row.guest]), [["Anak tiga", "=Nama <tamu>"]]);
  const workbook = await JSZip.loadAsync(await semesterWorkbook(report, "SK Lukas", "2026-S2"));
  const read = (file: string) => workbook.file(file)!.async("string");
  assert.match(await read("xl/workbook.xml"), /name="Keluarga"/);
  const childSheet = await read("xl/worksheets/sheet2.xml");
  assert.match(childSheet, /SK Lukas — Anak/);
  assert.match(childSheet, /P2</);
  assert.doesNotMatch(childSheet, /P1<|Nama &lt;tamu/);
  const familySheet = await read("xl/worksheets/sheet6.xml");
  assert.match(familySheet, /Ayah guru \(Hadir\)/);
  assert.match(familySheet, /=Nama &lt;tamu&gt;/);
  assert.doesNotMatch(familySheet, /<f>/);
});

test("kelas gabungan menghitung anak dan guru satu kali, mengikuti perubahan kebijakan antarpertemuan", async () => {
  const policy = { typeId: "kelas", version: 1, childClass: true, trackCompanions: true, includeOfficers: true, splitOfficers: false };
  const together: Meeting = {
    ...meeting(1, [
      { ...entry("Anak", true), kind: "child" },
      { ...entry("Ayah guru", true), kind: "teacher" },
      { ...entry("Ibu", null), kind: "companion" },
    ]), policy, familyLinks: [
      { childProfileId: "Anak", companionProfileId: "Ayah guru", role: "Ayah" },
      { childProfileId: "Anak", companionProfileId: "Ibu", role: "Ibu" },
    ],
  };
  const separate: Meeting = { ...together, id: "2", sequence: 2, policy: { ...policy, version: 2, splitOfficers: true } };
  const report = semesterReport([together, separate]);
  const combined = report.sections.find(section => section.key === "classCombined")!;
  assert.equal(combined.label, "Anak dan Guru");
  assert.deepEqual(combined.matrix.columns.map(c => [c.number, c.total, c.attended, c.pending]), [[1, 2, 2, 0]]);
  assert.deepEqual(combined.matrix.members.map(person => person.ratio), [1, 1]);
  assert.deepEqual(report.sections.find(s => s.key === "teacher")!.matrix.columns.map(c => c.number), [2]);
  assert.deepEqual(report.sections.find(s => s.key === "companion")!.matrix.columns.map(c => c.pending), [1, 1]);
  assert.equal(report.families[0].parents.length, 2);
  const excel = await JSZip.loadAsync(await semesterWorkbook(report, "Sintetis", "2026-S2"));
  assert.match(await excel.file("xl/workbook.xml")!.async("string"), /name="Anak dan Guru"/);
  const plainClass = semesterReport([{ ...together, policy: { ...policy, trackCompanions: false }, entries: [
    { ...entry("Anak", true), kind: "child" }, { ...entry("Guru", null), kind: "teacher" },
  ] }]);
  assert.deepEqual(plainClass.sections.map(s => s.key), ["classCombined"]);
  assert.equal(plainClass.sections[0].matrix.members[0].ratio, null);
  assert.equal(plainClass.families.length, 0);
});
