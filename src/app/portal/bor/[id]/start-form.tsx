"use client";
import { useActionState } from "react";
import { startBor } from "../actions";
import styles from "../../absensi-anggota/attendance.module.css";

export function StartBorForm({classId,requestId,date,count}:{classId:string;requestId:string;date:string;count:number}) {
  const [error,submit,pending] = useActionState(startBor,"");
  return <form action={submit} className={styles.flow}>
    {Object.entries({classId,requestId,date,count}).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
    <label className={styles.field}>Nama pertemuan<input required maxLength={200} name="title" className="input"/></label>
    <label className={styles.option}><input type="checkbox" defaultChecked name="counted"/>Dihitung pada laporan semester grup asal</label>
    {count>0 && <p className={styles.meta}>Sudah ada {count} pertemuan hari ini. Buka pertemuan sebelumnya melalui riwayat.</p>}
    <button className={styles.primary} disabled={pending}>{pending?"Membuka…":count ? "Mulai pertemuan tambahan":"Mulai pertemuan"}</button>
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </form>;
}
