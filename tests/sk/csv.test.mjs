import assert from "node:assert/strict";
import { test } from "node:test";
import { registrationCsvCell, skCsvCell } from "../../src/lib/sk-csv.ts";

test("kedua ekspor mempertahankan nilai, pemisah dan tanda kutip SK", () => {
  const cases = [
    [null, ""], [undefined, ""], ["", ""], [false, "false"], [0, "0"],
    ["Keluarga 01", "Keluarga 01"], ["a;b", '"a;b"'], ["a,b", '"a,b"'],
    ['Wali "A"', '"Wali ""A"""'], ["a\nb", '"a\nb"'], ["a\rb", '"a\rb"'],
    ["=jumlah", "=jumlah"],
  ];
  for (const [input, expected] of cases) {
    assert.equal(skCsvCell(input), expected);
    assert.equal(registrationCsvCell(input), expected);
  }
});

test("ekspor pendaftaran mempertahankan tanggal UTC sampai menit", () => {
  const date = new Date("2026-09-01T03:13:14.567+07:00");
  assert.equal(registrationCsvCell(date), "2026-08-31 20:13");
  // Rute absensi sudah memformat tanggal dengan fmtTgl sebelum serialisasi.
  assert.equal(skCsvCell(date), String(date));
});
