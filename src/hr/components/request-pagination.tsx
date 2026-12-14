import Link from "next/link";

export function requestedPage(value?: string | string[]) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function RequestPagination({ path, page, pageCount }: {
  path: string;
  page: number;
  pageCount: number;
}) {
  if (pageCount < 2) return null;
  const prefix = path + (path.includes("?") ? "&page=" : "?page=");
  return (
    <nav aria-label="Halaman daftar permohonan" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      {page > 1 && <Link className="py-3 font-bold text-blue-700" href={prefix + (page - 1)}>Sebelumnya</Link>}
      <span>Halaman {page} dari {pageCount}</span>
      {page < pageCount && <Link className="py-3 font-bold text-blue-700" href={prefix + (page + 1)}>Berikutnya</Link>}
    </nav>
  );
}
