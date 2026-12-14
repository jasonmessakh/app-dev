export const appUrl = () => (process.env.APP_URL ?? "").replace(/\/$/, "");

/** 0812… / +62812… -> 62812… */
export function waNumber(hp?: string | null) {
  const d = (hp ?? "").replace(/\D/g, "");
  if (!d) return null;
  return d.startsWith("0") ? `62${d.slice(1)}` : d;
}

export function waLink(hp: string | null | undefined, text: string) {
  const n = waNumber(hp);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
}

export const fmtTgl = (d: Date) =>
  d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

/** "2027-01-16T09:00" (WIB) -> Date */
export const parseLocal = (v: string) => new Date(`${v}:00+07:00`);
