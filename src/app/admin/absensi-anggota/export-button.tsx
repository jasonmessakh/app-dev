"use client";
import { btnGhost } from "../ui";
import { useState } from "react";
import type { SemesterReport } from "@/member-attendance/report";
import { semesterWorkbook, xlsxMime } from "@/member-attendance/report-xlsx";

export function ExportButton({ report, groupName, semester }: { report: SemesterReport; groupName: string; semester: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function download() {
    setBusy(true);
    setError(false);
    try {
      const bytes = await semesterWorkbook(report, groupName, semester);
      const url = URL.createObjectURL(new Blob([Uint8Array.from(bytes).buffer], { type: xlsxMime }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `Absensi-${groupName.replace(/[^\p{L}\p{N}-]+/gu, "-")}-${semester}.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return <div><button type="button" disabled={busy} className={btnGhost} onClick={download}>{busy ? "Menyiapkan…" : "Ekspor Excel"}</button>
    {error && <p role="alert">Ekspor gagal. Silakan ulangi.</p>}</div>;
}
