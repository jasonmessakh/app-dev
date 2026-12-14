export type SortQuery = Record<string, string | string[] | undefined>;
type SortValue = string | number | boolean | Date | null | undefined;
export type SortFields<T> = Record<string, (row: T) => SortValue>;
const collator = new Intl.Collator("id", { numeric: true, sensitivity: "base" });

const param = (key: string, scope?: string) => scope ? scope + "_" + key : key;

export function readSort(query: SortQuery, scope?: string) {
  const raw = query[param("sort", scope)];
  return { key: typeof raw === "string" ? raw : "", dir: query[param("dir", scope)] === "desc" ? "desc" as const : "asc" as const };
}

export function withDefaultSort(query: SortQuery, defaultKey: string, allowedKeys: readonly string[], scope?: string): SortQuery {
  if (allowedKeys.includes(readSort(query, scope).key)) return query;
  return { ...query, [param("sort", scope)]: defaultKey, [param("dir", scope)]: "asc" };
}

export function sortHref(query: SortQuery, key: string, scope?: string) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (Array.isArray(value)) value.forEach(item => params.append(name, item));
    else if (value !== undefined) params.set(name, value);
  }
  const current = readSort(query, scope);
  params.set(param("sort", scope), key);
  params.set(param("dir", scope), current.key === key && current.dir === "asc" ? "desc" : "asc");
  params.delete("page");
  return "?" + params.toString();
}

export function sortRows<T>(rows: T[], query: SortQuery, fields: SortFields<T>, scope?: string): T[] {
  const { key, dir } = readSort(query, scope);
  if (!Object.hasOwn(fields, key)) return rows;
  const value = fields[key];
  return [...rows].sort((a, b) => {
    const x = value(a), y = value(b);
    if (x == null || x === "") return y == null || y === "" ? 0 : 1;
    if (y == null || y === "") return -1;
    const result = typeof x === "string" || typeof y === "string"
      ? collator.compare(String(x), String(y)) : Number(x) - Number(y);
    return dir === "desc" ? -result : result;
  });
}
