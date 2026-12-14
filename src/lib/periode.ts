/** Periode persembahan: Jan–Jun = YYYY-S1, Jul–Des = YYYY-S2 (waktu Jakarta). */
export const PERIODE_RE = /^\d{4}-S[12]$/;

export function periodeDari(d: Date = new Date()): string {
  const j = new Date(d.toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  return `${j.getFullYear()}-S${j.getMonth() < 6 ? 1 : 2}`;
}

/** Geser periode n semester (n = -1 sebelumnya, n = 1 berikutnya). */
export function geserPeriode(p: string, n: number): string {
  const idx = Number(p.slice(0, 4)) * 2 + (Number(p.slice(-1)) - 1) + n;
  return `${Math.floor(idx / 2)}-S${(idx % 2) + 1}`;
}

export const rupiah = (n?: number | null) => (n == null ? "-" : `Rp ${n.toLocaleString("id-ID")}`);
