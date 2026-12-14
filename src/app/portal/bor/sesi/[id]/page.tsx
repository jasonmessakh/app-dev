import Link from "next/link";
import { notFound } from "next/navigation";
import { MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { BorError, readBorMeeting } from "@/bor/service";
import { showDate } from "../../../absensi-anggota/display";
import styles from "../../../absensi-anggota/attendance.module.css";
import { BorRoster } from "./roster";

export default async function BorSessionPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{hasil?:string}>}) {
  const {id}=await params, actor=await requireMobileUser("/portal/bor/sesi/"+id);
  const {group,meeting,entries,reasons}=await readBorMeeting(actor,id).catch(e=>{if(e instanceof BorError)notFound();throw e;});
  return <MobileShell><Link href={"/portal/bor/"+group.id} className={styles.back}>‹ {group.name}</Link>
    <h1 className={styles.title}>{meeting.title}</h1><p className={styles.banner}>{showDate(meeting.date)} · {
      meeting.cancelled?"Dibatalkan":meeting.counted?"Dihitung untuk semester":"Catatan saja"}</p>
    {(await searchParams).hasil==="tersimpan" && <p role="status">Absensi tersimpan.</p>}
    <BorRoster key={entries.map(a=>a.id+":"+a.version).join(",")} meetingId={id} entries={entries} reasons={reasons}
      readonly={meeting.cancelled || !group.active}/></MobileShell>;
}
