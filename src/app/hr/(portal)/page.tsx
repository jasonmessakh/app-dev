import { formatRequestDuration } from "@/hr/components/duration-format";
import Link from "next/link";
import { Status } from "@/hr/components/request-list";
import { pageUser } from "@/hr/auth";
import { pool } from "@/hr/db";
import { today } from "@/hr/domain";
import {
  isPortalReviewer, personalBalance, personalRequests, personalStats, reviewCount,
} from "@/hr/queries";
import styles from "./hub.module.css";

export const metadata = { title: "Cuti, Sakit, dan Izin" };

const number = new Intl.NumberFormat("id-ID");
const date = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

function formatDate(iso: string) {
  return date.format(new Date(iso + "T00:00:00Z"));
}

function formatPeriod(start: string, end: string) {
  if (start === end) return formatDate(start);
  return date.formatRange(new Date(start + "T00:00:00Z"), new Date(end + "T00:00:00Z"));
}

function BalanceCard({ balance, now }: { balance: Awaited<ReturnType<typeof personalBalance>>; now: string }) {
  const { year, available, grant, carryover, used, reserved, mandatory, balances } = balance;
  const free = balances.filter(bucket => bucket.bucket === "FREE");
  return <section aria-label="Saldo cuti" className={styles.balance}>
    <h2 className={styles.balanceLabel}>{available < 0 ? "Saldo cuti" : "Sisa cuti yang bisa diajukan"}</h2>
    <p className={styles.amount}><strong>{number.format(available)}</strong> hari</p>
    <details open className={styles.breakdown}>
      <summary>Rincian saldo</summary>
      {balance.correctionDebt > 0 && <p className={styles.note}>Sisa potongan koreksi {number.format(balance.correctionDebt)} hari. Potongan ini mengurangi jatah cuti bebas yang terbit berikutnya.</p>}
      {balances.length === 0 ? <p className={styles.note}>Hak cuti belum diterbitkan admin.</p> : <>
        <dl className={styles.rows}>
          {grant !== null && <div><dt>Hak cuti bebas {year}</dt><dd>{number.format(grant)} hari</dd></div>}
          {carryover > 0 && <div><dt>Sisa tahun sebelumnya yang berlaku</dt><dd>{number.format(carryover)} hari</dd></div>}
          {grant !== null && <>
            <div><dt>Cuti bebas terpakai dari hak {year}
              {balance.correctionSettled > 0 && <small>Termasuk {number.format(balance.correctionSettled)} hari untuk melunasi potongan koreksi.</small>}
            </dt><dd>{number.format(used)} hari</dd></div>
            <div><dt>Dicadangkan dari hak {year}</dt><dd>{number.format(reserved)} hari</dd></div>
          </>}
          <div><dt>Cuti wajib terjadwal {year}</dt><dd>{number.format(mandatory)} hari</dd></div>
        </dl>
        {free.length > 0 && <details className={styles.byYear}>
          <summary>Hak cuti per tahun</summary>
          <ul>{free.map(b => <li key={b.id}>
            <strong>{b.year} · {number.format(b.usable_until >= now ? b.available : 0)} hari tersisa</strong>
            <span>Berlaku hingga {formatDate(b.usable_until)}</span>
            <span>Terpakai {number.format(b.used)} · Dicadangkan {number.format(b.reserved)} · Hangus {number.format(b.expired + (b.usable_until < now ? b.available : 0))}</span>
          </li>)}</ul>
        </details>}
      </>}
    </details>
  </section>;
}

const categories = [
  { key: "CUTI", label: "Cuti" }, { key: "SAKIT", label: "Sakit" }, { key: "IZIN", label: "Izin" },
] as const;

export default async function Dashboard() {
  const actor = await pageUser();
  const now = today();
  const year = Number(now.slice(0, 4));
  const [balance, history, stats, pending, notifications] = await Promise.all([
    personalBalance(actor, now),
    personalRequests(actor, 1, 4),
    personalStats(actor, year),
    isPortalReviewer(actor) ? reviewCount(actor) : null,
    pool.query<{ id: string; message: string; link: string | null }>(
      `SELECT n.id, n.message, n.link FROM notification n JOIN profile p ON p.user_id=n.user_id
       WHERE p.id=$1 AND n.modul='hr' ORDER BY n.created_at DESC, n.id DESC LIMIT 4`,
      [actor.id],
    ),
  ]);

  return <div className={styles.hub}>
    <div>
      <Link href="/portal" className={styles.back}><span aria-hidden="true">←</span> Beranda</Link>
      <h1>Cuti, Sakit, dan Izin</h1>
    </div>
    <BalanceCard balance={balance} now={now} />
    {actor.roles.includes("KARYAWAN") && <Link href="/hr/new" className={styles.apply}>
      <span aria-hidden="true">＋</span> Ajukan permohonan
    </Link>}
    {pending !== null && <Link href="/hr/approval" className={styles.approval}>
      <span className={styles.queueIcon} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 7 2 2 4-5m3 3h8M3 15l2 2 4-5m3 3h8" />
        </svg>
      </span>
      <span><strong>Persetujuan tim</strong><small>{pending ? `${number.format(pending)} menunggu keputusan Anda` : "Tidak ada permohonan yang menunggu"}</small></span>
      <span className={styles.next} aria-hidden="true">›</span>
    </Link>}
    <section>
      <div className={styles.sectionHead}><h2>Riwayat permohonan saya</h2><Link href="/hr/requests">Lihat semua</Link></div>
      {history.items.length ? <ul className={styles.history}>{history.items.map(r => <li key={r.id}>
        <Link href={`/hr/requests/${r.id}`}>
          <span><strong>{r.type_name}</strong>
            {r.corrected && <small>Dikoreksi oleh Atasan 1</small>}
            <small>{formatPeriod(r.start_date, r.end_date)} · {formatRequestDuration(r.segment, r.total)}</small>
            {r.source === "MANDATORY" && <small>Penetapan cuti wajib</small>}
          </span>
          <Status status={r.status} />
        </Link>
      </li>)}</ul> : <p className={styles.empty}>Belum ada permohonan.</p>}
    </section>
    <section>
      <h2>Statistik saya tahun ini</h2>
      <p className={styles.note}>Hari yang tercatat dalam laporan {year}</p>
      <dl className={styles.stats}>{categories.map(({ key, label }) => <div key={key}>
        <dt>{label}</dt><dd>{number.format(stats[key])}</dd>
      </div>)}</dl>
    </section>
    {notifications.rows.length > 0 && <details className={styles.notifications}>
      <summary>Pemberitahuan</summary>
      <ul>{notifications.rows.map(n => <li key={n.id}><Link href={n.link ?? "/hr/requests"}>{n.message}</Link></li>)}</ul>
    </details>}
  </div>;
}
