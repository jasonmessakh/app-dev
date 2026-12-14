import type { AnswerGroup } from "../lib/answers";

export function AnswerList({ groups }: { groups: AnswerGroup[] }) {
  if (!groups.length) return <p className="text-sm text-gray-500">Belum diisi.</p>;
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.section}>
          <p className="mb-2 text-sm font-bold uppercase tracking-wide text-blue-700">{g.section}</p>
          <dl className="space-y-3">
            {g.items.map((it, i) => (
              <div key={i} className="rounded-2xl bg-gray-50 p-3">
                <dt className="text-xs font-semibold text-gray-500">{it.label}</dt>
                <dd className="mt-0.5 whitespace-pre-wrap break-words">{it.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

export function Panel({ title, badge, open, children }: { title: string; badge?: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="card group">
      <summary className="flex cursor-pointer list-none items-center gap-2">
        <span className="text-lg font-bold">{title}</span>
        {badge && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">{badge}</span>}
        <span className="ml-auto text-gray-500 transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}
