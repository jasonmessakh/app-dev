/** Format foto tersimpan saat ini dan URL HTTPS dari profil lama. */
export function profilePhotoSrc(value: string | null): string | null {
  if (!value) return null;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
