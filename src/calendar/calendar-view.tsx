import { btnGhost, nameLinkCls } from "@/app/admin/ui";
import { SortMenu } from "@/components/admin-sort";
import { sortRows } from "@/lib/admin-sort";
import Link from "next/link";
import type { CurrentUser } from "@/lib/auth";
import { calendarEvents } from "./events";
import { calendarModuleAccess, calendarLabel, calendarUrl, calendarWindow, jakartaDate, type CalendarEvent, type CalendarMode, type CalendarParams } from "./domain";
import { RefreshAgenda } from "./refresh";
import styles from "./calendar.module.css";

type Props = { user: CurrentUser; mode: CalendarMode; params: CalendarParams };

function AgendaItems({ items, admin = false }: { items: CalendarEvent[]; admin?: boolean }) {
  return <ul className={styles.list}>{items.map(event => <li key={event.id}>
    <div className={styles.kicker}>{event.module === "sk" ? "SK" : "Kepegawaian"}{event.time && " · " + event.time + " WIB"}</div>
    {event.href ? <Link className={admin ? nameLinkCls : styles.title} href={event.href}>{event.title}</Link> : <strong className={styles.title}>{event.title}</strong>}
    <div className={styles.muted}>{event.detail}</div>
  </li>)}</ul>;
}

export async function CalendarView({ user, mode, params }: Props) {
  const today = jakartaDate();
  const { month, start, next, previous, day, days, offset } = calendarWindow(params, today);
  const admin = mode === "admin";
  const access = calendarModuleAccess(user, mode);
  const bothModules = admin && access.sk && access.hr;
  const filter = bothModules && (params.modul === "hr" || params.modul === "sk") ? params.modul : undefined;
  const events = await calendarEvents(user, mode, start, next, filter);
  // The shared query orders each local date by time, then title and ID.
  const byDate = Map.groupBy(events, event => event.date);
  const selected = byDate.get(day) ?? [];
  const dates = Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const url = (m: string, d?: string) => calendarUrl(mode, m, d, filter);

  return <section className={`${styles.calendar} ${admin ? styles.desktop : ""}`}>
    <RefreshAgenda />
    <header className={styles.heading}>
      <h1>{admin ? "Kalender administrasi" : "Kalender"}</h1>
      <Link className={admin ? btnGhost : undefined} prefetch={false} href={url(today.slice(0, 7), today)}>Hari ini</Link>
    </header>
    {bothModules && <nav className={styles.filters} aria-label="Filter agenda">
      {([["Semua", undefined], ["SK", "sk"], ["Kepegawaian", "hr"]] as const).map(([label, key]) =>
        <Link key={label} prefetch={false} href={calendarUrl(mode, month, day, key)} aria-current={filter === key ? "true" : undefined}>{label}</Link>)}
    </nav>}
    <div className={styles.layout}>
      <div className={styles.panel}>
        <div className={styles.heading}><h2>{calendarLabel(start, { month: "long", year: "numeric" })}</h2>
          <div className={styles.arrows}>
            <Link prefetch={false} href={url(previous)} aria-label="Bulan sebelumnya">‹</Link>
            <Link prefetch={false} href={url(next.slice(0, 7))} aria-label="Bulan berikutnya">›</Link>
          </div>
        </div>
        <nav className={styles.days} aria-label="Pilih tanggal agenda">
          {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(d => <span key={d} className={styles.weekday}>{d}</span>)}
          {Array.from({ length: offset }, (_, i) => <span key={i} aria-hidden="true" />)}
          {dates.map(date => {
            const items = byDate.get(date) ?? [];
            return <Link key={date} href={admin ? url(month, date) : url(month, date) + "#agenda-" + date} prefetch={false}
              aria-label={calendarLabel(date, { dateStyle: "full" }) + (items.length ? `, ${items.length} agenda` : "")}
              aria-current={day === date ? "true" : undefined}
              className={`${styles.day} ${date === today ? styles.today : ""}`}>
              {Number(date.slice(-2))}<span className={styles.marks} aria-hidden="true">
                {items.some(e => e.module === "sk") && <i />}
                {items.some(e => e.module === "hr") && <i className={styles.hr} />}
              </span></Link>;
          })}
        </nav>
        {(access.sk || access.hr) && <div className={styles.legend} role="group" aria-label="Legenda agenda">
          {access.sk && <span><i /> SK</span>}
          {access.hr && <span><i className={styles.hr} /> Kepegawaian</span>}
        </div>}
      </div>
      {admin ? <section className={styles.panel} aria-labelledby="agenda-day">
        <h2 id="agenda-day">{calendarLabel(day, { weekday: "long", day: "numeric", month: "long" })}</h2>
        {selected.length > 1 && <SortMenu query={params} fields={[["modul", "Modul"], ["waktu", "Waktu"], ["judul", "Judul"], ["rincian", "Rincian"]]} />}
        {selected.length ? <AgendaItems admin items={sortRows(selected, params, { modul: r => r.module === "sk" ? "SK" : "Kepegawaian", waktu: r => r.time, judul: r => r.title, rincian: r => r.detail })} /> : <p className={styles.muted}>Belum ada agenda pada tanggal ini.</p>}
      </section> : <section className={styles.panel} aria-labelledby="agenda-month">
        <h2 id="agenda-month">Agenda {calendarLabel(start, { month: "long", year: "numeric" })}</h2>
        {events.length === 0 && <p className={styles.muted} id={"agenda-" + day}>Belum ada agenda pada bulan ini.</p>}
        {events.length > 0 && dates.map(date => {
          const items = byDate.get(date);
          if (!items && date !== params.hari) return null;
          return <section className={styles.dateGroup} key={date} id={"agenda-" + date}>
            <h3>{calendarLabel(date, { weekday: "long", day: "numeric", month: "long" })}</h3>
            {items ? <AgendaItems items={items} /> : <p className={styles.muted}>Belum ada agenda pada tanggal ini.</p>}
          </section>;
        })}
      </section>}
    </div>
  </section>;
}
