import { REPORT_CATEGORIES, REPORT_MONTHS, type MonthlyReport, type ReportCategory } from "./monthly-report";

const spreadsheetNs = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const packageRels = "http://schemas.openxmlformats.org/package/2006/relationships";
const documentRels = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const labels: Record<ReportCategory, string> = { IZIN: "Izin", SAKIT: "Sakit", CUTI: "Cuti" };

// The report occupies exactly 40 columns, A through AN.
const columns = Array.from({ length: 40 }, (_, i) =>
  i < 26 ? String.fromCharCode(65 + i) : "A" + String.fromCharCode(65 + i - 26),
);

function textCell(address: string, value: string, style: number) {
  // inlineStr makes names literal even when they start with "=". Escape Excel's
  // own _xHHHH_ syntax before escaping user text for the XML parser.
  const safe = value
    .replace(/_(x[\da-f]{4}_)/gi, "_x005F_$1")
    .replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\r/g, "&#13;");
  return `<c r="${address}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${safe}</t></is></c>`;
}

function styleId(block: number, header: boolean, firstColumn: boolean) {
  const band = block === 12 ? 2 : block % 2;
  return 3 + band * 4 + (header ? 0 : 2) + (firstColumn ? 1 : 0);
}

function stylesXml() {
  const font = (bold: boolean) =>
    `<font>${bold ? "<b/>" : ""}<sz val="10"/><color rgb="FF193551"/><name val="Calibri"/></font>`;
  const fill = (color: string) =>
    `<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf = (fontId: number, fillId: number, borderId: number, align: string) =>
    `<xf numFmtId="0" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center"/></xf>`;
  const formats = [xf(0, 0, 0, "left"), xf(1, 5, 0, "left"), xf(1, 6, 0, "left")];
  for (const fillId of [2, 3, 4]) {
    // Per color band: header, header with separator, value, value with separator.
    formats.push(xf(1, fillId, 0, "center"), xf(1, fillId, 1, "center"));
    const numberFont = fillId === 4 ? 1 : 0;
    formats.push(xf(numberFont, fillId, 0, "center"), xf(numberFont, fillId, 1, "center"));
  }
  return `<styleSheet xmlns="${spreadsheetNs}">
    <fonts count="2">${font(false)}${font(true)}</fonts>
    <fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
      ${["FFFFFF", "EAF4FC", "DCEAF5", "DFEAF4", "C4D9EB"].map(fill).join("")}</fills>
    <borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>
      <border><left style="thin"><color rgb="FF9BB3CA"/></left><right/><top/><bottom/><diagonal/></border></borders>
    <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="${formats.length}">${formats.join("")}</cellXfs>
    <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  </styleSheet>`;
}

function sheetXml(report: MonthlyReport, year: number, category: ReportCategory | "") {
  const merges = ["A1:A2"];
  const monthCells = [textCell("A1", "Nama", 1)];
  const categoryCells: string[] = [];
  const suffix = String(year).slice(-2);
  const blocks = [...REPORT_MONTHS.map((month) => month + suffix), "TOTAL"];
  blocks.forEach((title, block) => {
    const col = 1 + block * REPORT_CATEGORIES.length;
    merges.push(`${columns[col]}1:${columns[col + 2]}1`);
    monthCells.push(textCell(columns[col] + "1", title, styleId(block, true, true)));
    REPORT_CATEGORIES.forEach((type, i) => {
      categoryCells.push(textCell(columns[col + i] + "2", labels[type], styleId(block, true, i === 0)));
    });
  });
  const rows = [
    `<row r="1" ht="22" customHeight="1">${monthCells.join("")}</row>`,
    `<row r="2" ht="18" customHeight="1">${categoryCells.join("")}</row>`,
  ];
  for (const group of report.groups) {
    const groupRow = rows.length + 1;
    merges.push(`A${groupRow}:AN${groupRow}`);
    rows.push(`<row r="${groupRow}" ht="18" customHeight="1">${textCell("A" + groupRow, group.department, 2)}</row>`);
    for (const employee of group.employees) {
      const row = rows.length + 1;
      const cells = [textCell("A" + row, employee.name, 0)];
      [...employee.months, employee.totals].forEach((values, block) => {
        REPORT_CATEGORIES.forEach((type, i) => {
          const address = columns[1 + block * 3 + i] + row;
          const style = styleId(block, false, i === 0);
          const days = values[type];
          const show = (!category || category === type) && (block === 12 || days !== 0);
          if (!show) {
            cells.push(`<c r="${address}" s="${style}"/>`);
            return;
          }
          let formula = "";
          if (block === REPORT_MONTHS.length) {
            const monthlyCells = REPORT_MONTHS.map((_, month) => columns[1 + month * 3 + i] + row);
            formula = `<f>SUM(${monthlyCells.join(",")})</f>`;
          }
          cells.push(`<c r="${address}" s="${style}">${formula}<v>${days}</v></c>`);
        });
      });
      rows.push(`<row r="${row}">${cells.join("")}</row>`);
    }
  }
  return `<worksheet xmlns="${spreadsheetNs}">
    <dimension ref="A1:AN${rows.length}"/>
    <sheetViews><sheetView workbookViewId="0" showGridLines="0">
      <pane xSplit="1" ySplit="2" topLeftCell="B3" activePane="bottomRight" state="frozen"/>
      <selection pane="bottomRight" activeCell="B3" sqref="B3"/>
    </sheetView></sheetViews>
    <sheetFormatPr defaultRowHeight="16"/>
    <cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="37" width="8" customWidth="1"/>
      <col min="38" max="40" width="9" customWidth="1"/></cols>
    <sheetData>${rows.join("")}</sheetData>
    <mergeCells count="${merges.length}">${merges.map((ref) => `<mergeCell ref="${ref}"/>`).join("")}</mergeCells>
  </worksheet>`;
}

export async function buildMonthlyReportXlsx(report: MonthlyReport, year: number, category: ReportCategory | "" = "") {
  if (!Number.isInteger(year) || year < 2020 || year > 2100) throw new Error("Tahun laporan tidak valid.");
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    <Override PartName="/xl/workbook.xml" ContentType="${mime}.main+xml"/>
    <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
    <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  </Types>`);
  zip.file("_rels/.rels", `<Relationships xmlns="${packageRels}">
    <Relationship Id="rId1" Type="${documentRels}/officeDocument" Target="xl/workbook.xml"/>
  </Relationships>`);
  zip.file("xl/workbook.xml", `<workbook xmlns="${spreadsheetNs}" xmlns:r="${documentRels}">
    <bookViews><workbookView/></bookViews>
    <sheets><sheet name="Rekap ${year}" sheetId="1" r:id="rId1"/></sheets>
    <calcPr calcMode="auto" fullCalcOnLoad="1"/>
  </workbook>`);
  zip.file("xl/_rels/workbook.xml.rels", `<Relationships xmlns="${packageRels}">
    <Relationship Id="rId1" Type="${documentRels}/worksheet" Target="worksheets/sheet1.xml"/>
    <Relationship Id="rId2" Type="${documentRels}/styles" Target="styles.xml"/>
  </Relationships>`);
  zip.file("xl/styles.xml", stylesXml());
  zip.file("xl/worksheets/sheet1.xml", sheetXml(report, year, category));
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

export async function downloadMonthlyReportXlsx(report: MonthlyReport, year: number, category: ReportCategory | "" = "") {
  const bytes = await buildMonthlyReportXlsx(report, year, category);
  const url = URL.createObjectURL(new Blob([Uint8Array.from(bytes).buffer], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `rekap-bulanan-hrd-${year}.xlsx`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
