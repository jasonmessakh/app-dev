import { durationLabels, formatRequestDuration } from "./duration-format";
import { SortMenu } from "@/components/admin-sort";
import { sortRows, type SortQuery } from "@/lib/admin-sort";
import { z } from "zod/v4";
import { notFound } from "next/navigation";
import { pageUser } from "@/hr/auth";
import { correctionOptions } from "@/hr/request-correction";
import RequestCorrectionForm from "./request-correction-form";
import { requestDetail } from "@/hr/queries";
import { BusinessError, canReview, today, type Day } from "@/hr/domain";
import { Status } from "@/hr/components/request-list";
import RequestDecisions from "@/hr/components/request-decisions";
import Download from "@/hr/components/download";
export default async function RequestDetail({ id, sortQuery }: { id: string; sortQuery?: SortQuery }) {
  const u = await pageUser();
  if (!z.uuid().safeParse(id).success) notFound();
  const { request: r, decisions, file, corrections } = await requestDetail(u, id).catch(error => {
    if (error instanceof BusinessError) notFound();
    throw error;
  });
  const options = !sortQuery && r.status === "APPROVED" && r.assigned_approver === u.employee_id &&
    u.roles.includes("ATASAN_1") ? await correctionOptions(u, id) : null;
  const own = r.employee_id === u.employee_id,
    review = canReview(u, r);
  const actions: [string, string][] =
    own && r.status === "PENDING"
      ? [["WITHDRAW", "Tarik permohonan"]]
      : own && r.status === "APPROVED" && r.source === "PERSONAL" && r.start_date >= today()
        ? [["CANCEL", "Ajukan pembatalan"]]
        : review && r.status === "PENDING"
          ? [
              ["APPROVE", "Setujui"],
              ["REJECT", "Tolak"],
            ]
          : review && r.status === "CANCEL_REQUESTED"
            ? [
                ["APPROVE_CANCEL", "Terima pembatalan"],
                ["REJECT_CANCEL", "Tolak pembatalan"],
              ]
            : [];
  const dates: Day[] = Array.isArray(r.snapshot?.days) ? r.snapshot.days : [];
  const displayedDates = sortQuery ? sortRows(dates, sortQuery, {
    date: d => d.date, reason: d => d.reason, amount: d => d.amount,
  }, "dates") : dates;
  const displayedDecisions = sortQuery ? sortRows(decisions, sortQuery, {
    actor: d => d.full_name, action: d => d.action, note: d => d.note, time: d => new Date(d.created_at),
  }, "decisions") : decisions;
  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{r.type_name}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Status status={r.status} />
          {corrections.length > 0 && <span className="text-sm font-semibold text-gray-600">Dikoreksi oleh Atasan 1</span>}
        </div>
      </div>
      <section className="rounded-2xl border border-gray-200 bg-white p-6">
        <p className="font-bold">{r.full_name}</p>
        <p className="mt-2 text-sm text-gray-500">
          {r.start_date}{r.start_date !== r.end_date && ` hingga ${r.end_date}`} · {formatRequestDuration(r.segment, r.snapshot?.total)} ·{" "}
          {r.source === "MANDATORY" ? "Cuti wajib" : "Pengajuan pribadi"}
        </p>
        <h2 className="mt-6 mb-2 text-sm font-semibold">Alasan</h2>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {r.reason}
        </p>
        {file && (
          <div className="mt-4">
            <Download id={id} name={file.file_name} />
          </div>
        )}
        <details className="mt-5">
          <summary className="admin-disclosure cursor-pointer font-semibold">
            Rincian tanggal
          </summary>
          {sortQuery && <SortMenu query={sortQuery} scope="dates" fields={[["date","Tanggal"],["reason","Keterangan"],["amount","Durasi"]]} />}
          {!displayedDates.length && <p className="mt-3 text-sm text-gray-600">Rincian tanggal belum tercatat.</p>}
          {displayedDates.map((d) => (
            <p className="mt-3 flex justify-between gap-3 text-sm" key={d.date}>
              <span>
                {d.date} · {d.reason}
              </span>
              <strong>{formatRequestDuration(r.segment, d.amount)}</strong>
            </p>
          ))}
        </details>
      </section>
      {options && <RequestCorrectionForm
        id={id} version={r.version} date={r.start_date} options={options}
        currentType={r.type_id} currentSegment={r.segment} />}
      {corrections.length > 0 && <section className="space-y-3">
        <h2 className="text-lg font-bold">Riwayat koreksi</h2>
        <ol className="space-y-3">{corrections.map(c => <li key={c.id} className="space-y-2 rounded-xl border border-gray-200 bg-white p-4 text-sm">
          <p className="font-semibold">{c.actor_name} · Atasan 1</p>
          <p className="text-xs text-gray-600">{new Date(c.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB</p>
          <dl className="space-y-1">
            <div><dt className="inline font-medium">Sebelumnya · </dt><dd className="inline">{c.previous_type_name} · {durationLabels[c.previous_segment as keyof typeof durationLabels]} · potongan {Number(c.previous_deduction).toLocaleString("id-ID")} hari</dd></div>
            <div><dt className="inline font-medium">Setelah koreksi · </dt><dd className="inline">{c.next_type_name} · {durationLabels[c.next_segment as keyof typeof durationLabels]} · potongan {Number(c.next_deduction).toLocaleString("id-ID")} hari</dd></div>
          </dl>
          <p className="whitespace-pre-wrap break-words"><span className="font-medium">Alasan koreksi · </span>{c.reason}</p>
        </li>)}</ol>
      </section>}
      <RequestDecisions key={id} id={id} version={r.version} actions={actions} />
      <section>
        <h2 className="mb-4 font-bold">Jejak keputusan</h2>
        {sortQuery && <SortMenu query={sortQuery} scope="decisions" fields={[["actor","Pemeriksa"],["action","Tindakan"],["note","Catatan"],["time","Waktu"]]} />}
        {displayedDecisions.length ? (
          displayedDecisions.map((d) => (
            <div
              className="mb-3 rounded-xl border border-gray-200 p-4"
              key={d.id}
            >
              <p className="text-sm font-bold">
                {d.full_name} · {d.action}
              </p>
              <p className="mt-2 text-sm">
                {d.note || "Tanpa catatan tambahan."}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                {new Date(d.created_at).toLocaleString("id-ID", {
                  timeZone: "Asia/Jakarta",
                })}
              </p>
            </div>
          ))
        ) : (
          <p className="text-sm text-gray-500">Belum ada keputusan manual.</p>
        )}
      </section>
    </div>
  );
}
