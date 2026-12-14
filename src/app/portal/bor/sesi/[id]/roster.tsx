"use client";
import { useState,useTransition } from "react";
import { useRouter } from "next/navigation";
import type { BorEntry,BorMark } from "@/bor/service";
import { kindLabels } from "../../../absensi-anggota/display";
import type { ParticipantKind } from "@/lib/member-attendance";
import styles from "../../../absensi-anggota/attendance.module.css";
import { recordBor } from "../../actions";

export function BorRoster({meetingId,entries,reasons,readonly}:{meetingId:string;entries:BorEntry[];
  reasons:{id:string;label:string}[];readonly:boolean}) {
  const [draft,setDraft]=useState(entries);
  const [busy,run]=useTransition(), [feedback,setFeedback]=useState({ok:true,message:""});
  const router=useRouter();
  function update(id:string,patch:Partial<BorEntry>) {
    setDraft(rows=>rows.map(row=>row.id===id?{...row,...patch}:row));
    setFeedback({ok:true,message:""});
  }
  function save() {
    const changes:BorMark[]=[];
    draft.forEach((row,i)=>{
      const old=entries[i];
      if (row.present!==null && (row.present!==old.present || row.note!==old.note || row.reasonId!==old.reasonId))
        changes.push({entryId:row.id,present:row.present,version:row.version,note:row.note,reasonId:row.reasonId});
    });
    if (!changes.length) {setFeedback({ok:true,message:"Tidak ada perubahan."});return;}
    run(async()=>{
      try {
        const result=await recordBor(meetingId,changes);
        if(result.ok) {
          router.replace("/portal/bor/sesi/"+meetingId+"?hasil=tersimpan",{scroll:false});
          router.refresh();
        } else setFeedback(result);
      } catch {setFeedback({ok:false,message:"Periksa data terbaru sebelum mencoba kembali."});}
    });
  }
  return <form onSubmit={e=>{e.preventDefault();save();}}>
    <p className={styles.progress}>{draft.filter(e=>e.present===true).length} hadir · {draft.filter(e=>e.present===false).length} tidak hadir · {draft.filter(e=>e.present===null).length} belum dicatat</p>
    {draft.map(row=><fieldset key={row.id} className={styles.participant} disabled={busy||readonly} aria-label={row.name+" · "+row.group}>
      <div className={styles.rowTitle}><strong>{row.name}</strong><small>{kindLabels[row.kind as ParticipantKind]??"Peserta"}</small></div>
      <p>{row.group}</p>
      <div className={styles.choices}>{[true,false].map(value=><button key={String(value)} type="button" aria-pressed={row.present===value}
        onClick={()=>{if (row.present!==value) update(row.id,{present:value,note:null,reasonId:null});}}>{value?"Hadir":"Tidak hadir"}</button>)}</div>
      {row.present===true && <label className={styles.field}>Catatan hadir (opsional)<input className="input" maxLength={500}
        value={row.note??""} onChange={e=>update(row.id,{note:e.target.value||null})}/></label>}
      {row.present===false && <label className={styles.field}>Alasan (opsional)<select className="input" value={row.reasonId??""}
        onChange={e=>update(row.id,{reasonId:e.target.value||null})}><option value="">Tanpa alasan</option>
        {row.reasonId && !reasons.some(r=>r.id===row.reasonId) && <option value={row.reasonId}>{row.reasonLabel}</option>}
        {reasons.map(r=><option value={r.id} key={r.id}>{r.label}</option>)}</select></label>}
    </fieldset>)}
    {!readonly && <button className={styles.primary} disabled={busy}>{busy?"Menyimpan…":"Simpan absensi BOR"}</button>}
    {feedback.message && <p role={feedback.ok?"status":"alert"} className={feedback.ok?styles.meta:styles.error}>{feedback.message}</p>}
    {!feedback.ok && <button className={styles.secondary} type="button" onClick={()=>router.refresh()}>Muat data terbaru</button>}
  </form>;
}
