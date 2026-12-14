import { parentAttendanceText, semesterMatrix, type SemesterMatrix, type SemesterReport } from "./report";

export const xlsxMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const spreadsheet = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const relationships = "http://schemas.openxmlformats.org/package/2006/relationships";
const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

type Value = { value: string | number; style?: number } | string | number;
function colName(n: number) {
  let column = "";
  while (n > 0) {
    column = String.fromCharCode(65 + (n - 1) % 26) + column;
    n = Math.floor((n - 1) / 26);
  }
  return column;
}

function cell(address: string, input: Value) {
  const { value, style = 0 } = typeof input === "object" ? input : { value: input };
  if (typeof value === "number") return `<c r="${address}" s="${style}"><v>${value}</v></c>`;
  const escaped = value.replace(/_(x[\da-f]{4}_)/gi, "_x005F_$1")
    .replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r/g, "&#13;");
  return `<c r="${address}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escaped}</t></is></c>`;
}

type Sheet = { name: string; rows: Value[][]; headers: number[]; freeze: number };

function matrixSheet(matrix: SemesterMatrix, title: string, sheetName: string, nameHeader: string): Sheet {
  const { columns, members, incompleteCount } = matrix;
  const rows: Value[][] = [
    [title], [`${columns.length} pertemuan dihitung · ${incompleteCount} belum lengkap`],
    [nameHeader, ...columns.map(c => `P${c.number}`), "Hadir", "Total pertemuan", "Persentase", "Status"],
    ...members.map(p => [p.name, ...p.cells, p.present, p.eligible, p.ratio === null ? "—" : { value: p.ratio, style: 1 }, { value: p.label, style: p.ratio === null ? 0 : p.label === "Aman" ? 3 : 4 }]),
    ["Jumlah hadir", ...columns.map(c => c.attended)],
    ["Persentase pertemuan", ...columns.map(c => c.pending || !c.total ? "—" : { value: c.attended / c.total, style: 1 })],
    [],
    ["Pertemuan", "Tanggal WIB", "Sesi hari itu", "Nama pertemuan", "Peserta", "Belum dicatat"],
    ...columns.map(c => [`P${c.number}`, c.date, c.sequence, c.title ?? "", c.total, c.pending]),
  ];
  return { name: sheetName, rows, headers: [0, 2, members.length + 6], freeze: 3 };
}

function worksheet(sheet: Sheet) {
  const sheetData = sheet.rows.map((row, i) => {
    const cells = row.map((v, j) => cell(colName(j + 1) + (i + 1),
      sheet.headers.includes(i) && typeof v === "string" ? { value: v, style: 2 } : v));
    return `<row r="${i + 1}">${cells.join("")}</row>`;
  }).join("");
  const last = sheet.rows.reduce((longest, row) => Math.max(longest, row.length), 2);
  return `<worksheet xmlns="${spreadsheet}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="${sheet.freeze}" topLeftCell="B${sheet.freeze + 1}" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="32" customWidth="1"/><col min="2" max="${last}" width="22" customWidth="1"/></cols><sheetData>${sheetData}</sheetData></worksheet>`;
}

export async function semesterWorkbook(report: SemesterMatrix | SemesterReport, groupName: string, semester: string) {
  const { default: JSZip } = await import("jszip");
  const title = `Absensi anggota SK · ${groupName} · ${semester}`;
  const sheets: Sheet[] = [];
  if (!("sections" in report) || !report.sections.length || report.legacyOnly) {
    const matrix = "sections" in report ? report.sections[0]?.matrix ?? semesterMatrix([]) : report;
    sheets.push(matrixSheet(matrix, title, "Absensi semester", "Nama anggota"));
  } else {
    for (const section of report.sections) {
      sheets.push(matrixSheet(section.matrix, `${groupName} — ${section.label} · ${semester}`, section.label, "Nama peserta"));
    }
    if (report.families.length) {
      const rows: Value[][] = [
        [`${groupName} — Keluarga · ${semester}`],
        ["Pertemuan", "Tanggal WIB", "Anak", "Kehadiran anak", "Ayah", "Ibu", "Pendamping lain (hadir)"],
        ...report.families.map(row => [`P${row.number}`, row.date, row.child, row.status,
          parentAttendanceText(row, "Ayah"), parentAttendanceText(row, "Ibu"), row.guest ?? ""]),
        ["Kunjungan pendamping lain", report.families.filter(row => row.guest !== null).length],
      ];
      sheets.push({ name: "Keluarga", rows, headers: [0, 1], freeze: 2 });
    }
  }
  const zip = new JSZip();
  const overrides = sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("");
  zip.file("[Content_Types].xml", `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${xlsxMime}.main+xml"/>${overrides}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  zip.file("_rels/.rels", `<Relationships xmlns="${relationships}"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  const descriptors = sheets.map((sheet, i) => `<sheet name="${sheet.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("");
  zip.file("xl/workbook.xml", `<workbook xmlns="${spreadsheet}" xmlns:r="${office}"><sheets>${descriptors}</sheets></workbook>`);
  const sheetRels = sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${office}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("");
  zip.file("xl/_rels/workbook.xml.rels", `<Relationships xmlns="${relationships}">${sheetRels}<Relationship Id="rId${sheets.length + 1}" Type="${office}/styles" Target="styles.xml"/></Relationships>`);
  zip.file("xl/styles.xml", `<styleSheet xmlns="${spreadsheet}">
    <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
    <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
      ${["612E8F", "DCFCE7", "FEE2E2"].map(color => `<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`).join("")}</fills>
    <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
    <cellStyleXfs count="1"><xf/></cellStyleXfs>
    <cellXfs count="5"><xf/><xf numFmtId="10" applyNumberFormat="1"/>
      <xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fillId="3" applyFill="1"/><xf fillId="4" applyFill="1"/></cellXfs>
    <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  </styleSheet>`);
  sheets.forEach((sheet, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, worksheet(sheet)));
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
