import assert from "node:assert/strict";
import { test } from "node:test";
import JSZip from "jszip";
import { buildMonthlyReport, type ReportCategory, type ReportRosterEmployee, type ReportRow } from "../../src/hr/monthly-report";
import { buildMonthlyReportXlsx } from "../../src/hr/monthly-report-xlsx";

const staff: ReportRosterEmployee[] = [
  { employee_id: "1", code: "U01", full_name: "=Tes & <nama> _x0001_", department_id: "SK", departments: ["SK"] },
  { employee_id: "2", code: "U02", full_name: "Pegawai tanpa pengajuan", department_id: "EUNIKE", departments: ["EUNIKE"] },
];
const sample: ReportRow = {
  employee_id: "1", code: "U01", full_name: staff[0].full_name, department_id: "SK",
  category: "IZIN", type_name: "Izin", date: "2026-01-02", fraction: 0.5, request_id: "izin-1", source: "PERSONAL",
};
const days: ReportRow[] = [sample, {
  ...sample, category: "CUTI", type_name: "Cuti", date: "2026-12-01", fraction: 1, request_id: "cuti-1",
}];

async function openSheet(people = staff, details = days, department = "", category: ReportCategory | "" = "") {
  const report = buildMonthlyReport(people, details, department, category);
  const bytes = await buildMonthlyReportXlsx(report, 2026, category);
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
  const workbook = zip.file("xl/workbook.xml");
  const sheet = zip.file("xl/worksheets/sheet1.xml");
  assert.ok(workbook && sheet, "Berkas harus memuat workbook dan lembar rekap");
  return { workbook: await workbook.async("string"), sheet: await sheet.async("string") };
}

function cell(sheet: string, address: string) {
  const match = new RegExp('<c r="' + address + '"[^>]*?(?:/>|>[\\s\\S]*?</c>)').exec(sheet);
  assert.ok(match, "Sel " + address + " tidak ditemukan");
  return match[0];
}

test("XLSX dapat dibuka kembali dengan 40 kolom, judul dua tingkat, unit, nama literal dan hari numerik", async () => {
  const { workbook, sheet } = await openSheet();
  assert.match(workbook, /<sheet name="Rekap 2026"/);
  assert.match(sheet, /<dimension ref="A1:AN6"/);
  for (const ref of ["A1:A2", "B1:D1", "AI1:AK1", "AL1:AN1", "A3:AN3", "A5:AN5"])
    assert.ok(sheet.includes('<mergeCell ref="' + ref + '"/>'), ref);
  const headers = {
    A1: "Nama", B1: "Jan26", AI1: "Des26", AL1: "TOTAL",
    B2: "Izin", C2: "Sakit", D2: "Cuti", AL2: "Izin", AM2: "Sakit", AN2: "Cuti",
  };
  for (const [address, title] of Object.entries(headers))
    assert.ok(cell(sheet, address).includes(">" + title + "</t>"), address + " harus berisi " + title);
  assert.match(cell(sheet, "A3"), />EUNIKE<\/t>/);
  assert.match(cell(sheet, "A4"), />Pegawai tanpa pengajuan<\/t>/);
  assert.match(cell(sheet, "A5"), />SK<\/t>/);
  assert.match(cell(sheet, "A6"), /t="inlineStr".*>=Tes &amp; &lt;nama&gt; _x005F_x0001_<\/t>/);
  assert.doesNotMatch(cell(sheet, "A6"), /<f(?:\s|>)/);
  const yearlyReferences = {
    AL6: "B6,E6,H6,K6,N6,Q6,T6,W6,Z6,AC6,AF6,AI6",
    AM6: "C6,F6,I6,L6,O6,R6,U6,X6,AA6,AD6,AG6,AJ6",
    AN6: "D6,G6,J6,M6,P6,S6,V6,Y6,AB6,AE6,AH6,AK6",
  };
  for (const [address, refs] of Object.entries(yearlyReferences))
    assert.ok(cell(sheet, address).includes("<f>SUM(" + refs + ")</f>"), "Rumus " + address);
  for (const [address, value] of Object.entries({ B6: 0.5, AK6: 1, AL6: 0.5, AM6: 0, AN6: 1, AN4: 0 })) {
    const numberCell = cell(sheet, address);
    assert.ok(numberCell.includes("<v>" + value + "</v>"), address + " harus bernilai " + value);
    assert.doesNotMatch(numberCell, /t="(?:s|str|inlineStr)"/);
  }
  assert.doesNotMatch(cell(sheet, "B4"), /<v>/);
});

test("filter kategori dengan hasil nol mempertahankan pegawai unit dan hanya memberi total pada kategori terpilih", async () => {
  const { sheet } = await openSheet(staff, days, "SK", "SAKIT");
  assert.match(sheet, /<dimension ref="A1:AN4"/);
  assert.match(cell(sheet, "A3"), />SK<\/t>/);
  assert.match(cell(sheet, "A4"), />=Tes &amp;/);
  assert.doesNotMatch(sheet, /EUNIKE|Pegawai tanpa pengajuan/);
  assert.match(cell(sheet, "AM4"), /<v>0<\/v>/);
  assert.match(cell(sheet, "AM4"), /<f>SUM\(C4,.*AJ4\)<\/f>/);
  for (const address of ["B4", "C4", "AK4", "AL4", "AN4"])
    assert.doesNotMatch(cell(sheet, address), /<(?:f|v)>/);
});

test("tanpa pegawai XLSX tetap memiliki satu lembar dengan kedua baris judul", async () => {
  const { sheet } = await openSheet([], []);
  assert.match(sheet, /<dimension ref="A1:AN2"/);
  assert.deepEqual([...sheet.matchAll(/<row r="(\d+)"/g)].map(row => row[1]), ["1", "2"]);
  assert.match(cell(sheet, "AN2"), />Cuti<\/t>/);
});
