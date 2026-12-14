import Link from "next/link";
import { notFound } from "next/navigation";
import { MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { AttendanceError, listManagedGroups, readSession } from "@/lib/member-attendance";
import { home, kindLabels, showDate, showTime } from "../display";
import { Roster } from "../roster";
import styles from "../attendance.module.css";

export const metadata = { title: "Sesi absensi anggota · Yayasan Eunike" };

export default async function SessionPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ hasil?: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const user = await requireMobileUser(home + "/" + id);
  if (!user.profileId) notFound();
  const data = await readSession(user.profileId, id).catch(error => {
    if (error instanceof AttendanceError) notFound();
    throw error;
  });
  const { session, entries } = data;
  const group = (await listManagedGroups(user.profileId)).find(g => g.id === session.groupId);
  if (!group) notFound();
  const back = home + "?grup=" + group.id;
  const readOnly = Boolean(session.cancelledAt || session.meetingKind === "bor");
  const summary = (await searchParams).hasil === "ringkasan" || readOnly;

  return <MobileShell>
    <Link className={styles.back} href={back}>‹ {group.name}</Link>
    <h1 className={styles.title}>{summary ? "Ringkasan sesi" : "Catat kehadiran"}</h1>
    <div className={styles.banner}>
      <h2>{session.name || group.name}</h2>
      <p>{showDate(session.date)} · {showTime(session.startedAt)}</p>
      <p>Sesi {session.sequence} · {session.cancelledAt ? "Dibatalkan" : session.counted ? "Dihitung untuk semester" : "Catatan kehadiran saja"}</p>
    </div>
    {summary ? <section className={styles.card}>
      <h2>{session.total} peserta</h2>
      <dl className={styles.summary}>
        <div><dt>Hadir</dt><dd>{session.present}</dd></div>
        <div><dt>Tidak hadir</dt><dd>{session.absent}</dd></div>
        <div><dt>Belum dicatat</dt><dd>{session.pending}</dd></div>
      </dl>
      {session.policy && <ul className={styles.list}>{Object.entries(kindLabels).map(([kind,label]) => {
        const members = entries.filter(row => row.kind === kind);
        return members.length > 0 && <li key={kind}>{label} · {members.filter(row => row.present === true).length} hadir dari {members.length}</li>;
      })}{session.policy.trackCompanions && <li>Pendamping lain tercatat · {session.guestCount}</li>}</ul>}
      {readOnly ? <>
        <p role="status">{session.cancelledAt ? "Pertemuan sudah dibatalkan. Data kehadiran tersimpan sebagai riwayat." : "Kehadiran pertemuan ini dikelola melalui layanan BOR."}</p>
        <ul className={styles.list}>{entries.map(row => <li key={row.profileId}>{row.name} · {row.present === true ? "Hadir" : row.present === false ? "Tidak hadir" : "Belum dicatat"}</li>)}</ul>
      </> : <Link className={styles.primary} href={home + "/" + id}>{session.pending ? "Lanjutkan pencatatan" : "Lihat daftar kehadiran"}</Link>}
      <Link className={styles.secondary} href={back}>Kembali ke grup</Link>
    </section> : <Roster {...data}
      key={entries.map(entry => entry.profileId + ":" + entry.version).join(",")} />}
  </MobileShell>;
}
