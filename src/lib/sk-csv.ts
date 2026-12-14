// Ekspor SK mengutip sel yang mengandung pemisah. Laporan HR mempunyai kontrak tersendiri.
export function skCsvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
  return /[",\n\r;]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function registrationCsvCell(value: unknown): string {
  const formatted = value instanceof Date
    ? value.toISOString().slice(0, 16).replace("T", " ")
    : value;
  return skCsvCell(formatted);
}
