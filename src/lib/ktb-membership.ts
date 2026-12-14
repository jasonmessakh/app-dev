export const ktbKelompokTypeId = "1ddb619d-66dc-4cab-bd1a-5b785052af82";

export function selectsMultipleKtb(ids: readonly string[], types: ReadonlyMap<string,string | null>) {
  return ids.filter(id => types.get(id) === ktbKelompokTypeId).length > 1;
}

// Postgres.js (activation) and pg (group management) expose different field names.
export function isKtbMembershipConflict(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const pg = error as {code?:string;constraint?:string;constraint_name?:string;cause?:unknown};
  if (pg.code === "23505" && (pg.constraint ?? pg.constraint_name) === "profile_group_active_ktb_uq") return true;
  return Boolean(pg.cause && pg.cause !== error && isKtbMembershipConflict(pg.cause));
}
