import Link from "next/link";
import { notFound } from "next/navigation";
import { MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { listManagedGroups, listSessions, wibDate } from "@/lib/member-attendance";
import { home, showDate, showTime } from "./display";
import { StartForm } from "./start-form";
import styles from "./attendance.module.css";

export const metadata = { title: "Absensi anggota SK · Yayasan Eunike" };

export default async function AttendanceHome({ searchParams }: {
  searchParams: Promise<{ grup?: string }>;
}) {
  const user = await requireMobileUser(home);
  const { grup } = await searchParams;
  const groups = user.profileId ? await listManagedGroups(user.profileId) : [];
  const group = grup ? groups.find(item => item.id === grup) : groups.length === 1 ? groups[0] : undefined;
  if (grup && !group) notFound();
  const sessions = group ? await listSessions(user.profileId!, group.id) : [];
  const date = wibDate();
  const today = sessions.filter(session => session.date === date);
  return <MobileShell>
    <Link className={styles.back} href="/portal">‹ Beranda</Link>
    <h1 className={styles.title}>Absensi anggota SK</h1>
    {groups.length === 0 ? <p className={styles.card}>Belum ada grup yang Anda urus.</p> : <>
      {(groups.length > 1 || !group) && <section className={styles.card}>
        <h2>Pilih grup</h2>
        <ul className={styles.list}>{groups.map(item => <li key={item.id}>
          <Link href={home + "?grup=" + item.id} aria-current={group?.id === item.id ? "page" : undefined}
            className={styles.groupLink}>{item.name}<span aria-hidden="true">{group?.id === item.id ? "✓" : "›"}</span></Link>
        </li>)}</ul>
      </section>}
      {group && <>
        <section className={styles.card}>
          <h2>{group.name}</h2><p className={styles.meta}>{showDate(date)}</p>
          <StartForm key={group.id + date} groupId={group.id} date={date}
            sessions={today.map(s => ({ id: s.id, sequence: s.sequence, time: showTime(s.startedAt), pending: s.pending, closed: Boolean(s.cancelledAt || s.meetingKind === "bor") }))} />
        </section>
        <section className={styles.card}><h2>Riwayat absensi</h2>
          {sessions.length === 0 ? <p className={styles.meta}>Belum ada sesi absensi untuk grup ini.</p> :
            <ul className={styles.list}>{sessions.map(s => <li key={s.id}>
              <Link href={home + "/" + s.id} className={styles.sessionLink}>
                <strong>{s.name || "Sesi " + s.sequence}</strong>
                <span>{showDate(s.date)} · {showTime(s.startedAt)} · Sesi {s.sequence}</span>
                <span>{s.cancelledAt ? "Dibatalkan · riwayat" : s.counted ? "Dihitung untuk semester" : "Catatan kehadiran saja"}</span>
                <span>{s.present} hadir · {s.absent} tidak hadir · {s.pending} belum dicatat</span>
                 {s.policy?.trackCompanions && <span>{s.guestCount} pendamping lain tercatat</span>}
              </Link></li>)}</ul>}
        </section>
      </>}
    </>}
  </MobileShell>;
}
