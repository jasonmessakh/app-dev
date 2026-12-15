/** Format sandi awal yang disepakati untuk akun Member baru. */
export function initialMemberPassword(birthday: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return null;
  const date = new Date(birthday + "T00:00:00Z");
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== birthday || date > new Date()) return null;
  const [year, month, day] = birthday.split("-");
  return [month, day, year].join("-");
}
