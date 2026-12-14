import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { BorError, borClassSessions } from "@/bor/service";
import { wibDate } from "@/lib/member-attendance";
import { showDate } from "../../absensi-anggota/display";
import styles from "../../absensi-anggota/attendance.module.css";
import { StartBorForm } from "./start-form";

export default async function BorClassPage({params}:{params:Promise<{id:string}>}) {
  const {id}=await params, actor=await requireMobileUser("/portal/bor/"+id);
  const {group,meetings}=await borClassSessions(actor,id).catch(e=>{if(e instanceof BorError)notFound();throw e;});
  const date=wibDate();
  return <MobileShell><Link className={styles.back} href="/portal/bor">‹ Kelas BOR</Link><h1 className={styles.title}>{group.name}</h1>
    {group.active && <section className={styles.card}><h2>Pertemuan {showDate(date)}</h2><StartBorForm classId={id} date={date} requestId={randomUUID()}
      count={meetings.filter(s=>s.date===date).length}/></section>}
    <section className={styles.card}><h2>Riwayat pertemuan</h2>
      {meetings.length ? <ul className={styles.list}>{meetings.map(s=><li key={s.id}>
        <Link className={styles.sessionLink} href={"/portal/bor/sesi/"+s.id}><strong>{s.title}</strong>
          <span>{showDate(s.date)} · {s.cancelled?"Dibatalkan":s.counted?"Dihitung untuk semester":"Catatan saja"}</span>
        </Link></li>)}</ul> : <p>Belum ada pertemuan.</p>}
    </section></MobileShell>;
}
