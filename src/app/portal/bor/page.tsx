import Link from "next/link";
import { MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { listBorClasses } from "@/bor/service";
import styles from "../absensi-anggota/attendance.module.css";

export default async function BorHome() {
  const actor=await requireMobileUser("/portal/bor");
  const classes=await listBorClasses(actor);
  return <MobileShell><Link className={styles.back} href="/portal">‹ Beranda</Link>
    <h1 className={styles.title}>Absensi BOR</h1>
    <section className={styles.card}><h2>Kelas BOR</h2>
      {classes.length ? <ul className={styles.list}>{classes.map(c=><li key={c.id}>
        <Link className={styles.groupLink} href={"/portal/bor/"+c.id}>{c.name}<span aria-hidden="true">›</span></Link></li>)}</ul>
        : <p>Belum ada kelas BOR yang ditugaskan kepada Anda.</p>}
    </section></MobileShell>;
}
