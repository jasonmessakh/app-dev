import Link from "next/link";
import { calendarEvents, calendarUser } from "@/calendar/events";
import { calendarLabel, calendarUrl, jakartaDate, shiftDays, upcomingEvents } from "@/calendar/domain";
import { RefreshAgenda } from "@/calendar/refresh";
import styles from "@/calendar/calendar.module.css";

export async function UpcomingAgenda() {
  const user = await calendarUser("personal");
  const now = new Date(), today = jakartaDate(now);
  const items = upcomingEvents(await calendarEvents(user, "personal", today, shiftDays(today, 31)), now);
  return <section className={styles.upcoming}>
    <RefreshAgenda />
    <div className={styles.heading}><h2>Agenda Berikutnya</h2><Link href="/kalender">Lihat kalender <span aria-hidden="true">→</span></Link></div>
    {items.length ? <ul className={styles.upcomingList}>{items.map(e => <li key={e.id}>
      <Link href={calendarUrl("personal", e.date.slice(0, 7), e.date) + "#agenda-" + e.date}><span className={styles.stamp}>
        <b>{Number(e.date.slice(8))}</b>{calendarLabel(e.date, { month: "short" })}</span>
        <span><strong>{e.title}</strong><small>{e.time ? e.time + " WIB" : e.detail}</small></span><span aria-hidden="true" className={styles.chevron}>›</span></Link>
    </li>)}</ul> : <p className={styles.muted}>Belum ada agenda dalam 31 hari ke depan.</p>}
  </section>;
}
