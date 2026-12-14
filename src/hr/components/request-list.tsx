import { formatRequestDuration } from "./duration-format";
import Link from "next/link";
import { statusLabels } from "@/hr/domain";
export interface RequestSummary {
  id: string;
  full_name: string;
  type_name: string;
  start_date: string;
  end_date: string;
  status: string;
  source: string;
  total: number | string;
  segment: string;
  corrected?: boolean;
}
export function Status({ status }: { status: string }) {
  const colors =
    status === "APPROVED"
      ? "bg-green-50 text-green-700"
      : status === "PENDING" || status === "CANCEL_REQUESTED"
        ? "bg-amber-50 text-amber-800"
        : status === "REJECTED"
          ? "bg-red-50 text-red-700"
          : "bg-gray-100 text-gray-600";
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${colors}`}
    >
      {statusLabels[status] || status}
    </span>
  );
}
export default function RequestList({ items, basePath = "/hr/requests" }: { items: RequestSummary[]; basePath?: string }) {
  if (!items.length)
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <h3 className="font-semibold">Belum ada permohonan</h3>
        <p className="mt-2 text-sm text-gray-500">
          Permohonan yang dikirim akan muncul di sini.
        </p>
      </div>
    );
  return (
    <div className="space-y-3">
      {items.map((r) => (
        <Link
          href={`${basePath}/${r.id}`}
          key={r.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm"
        >
          <div className="min-w-0">
            <p className="mb-1 text-xs text-gray-500">
              {r.full_name}
              {r.source === "MANDATORY" ? " · Cuti wajib" : ""}
            </p>
            <h3 className="font-semibold">{r.type_name}</h3>
            {r.corrected && <p className="text-xs font-medium text-gray-600">Dikoreksi oleh Atasan 1</p>}
            <p className="mt-1 text-sm text-gray-500">
              {r.start_date}{r.start_date !== r.end_date && ` hingga ${r.end_date}`} · {formatRequestDuration(r.segment, r.total)}
            </p>
          </div>
          <Status status={r.status} />
        </Link>
      ))}
    </div>
  );
}
