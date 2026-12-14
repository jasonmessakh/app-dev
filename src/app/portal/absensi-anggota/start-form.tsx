"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createSessionAction } from "./actions";
import { home } from "./display";
import styles from "./attendance.module.css";

type TodaySession = { id: string; sequence: number; time: string; pending: number; closed: boolean };

export function StartForm({ groupId, date, sessions }: { groupId: string; date: string; sessions: TodaySession[] }) {
  const router = useRouter();
  const [confirmCount, setConfirmCount] = useState<number | null>(null);
  const [counted, setCounted] = useState(true);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, run] = useTransition();
  const count = sessions.length;
  const confirming = count > 0 && confirmCount === count;
  return <div className={styles.flow}>
    {count > 0 && <>
      <p><strong>{count} sesi hari ini</strong></p>
      {sessions.map(s => <Link className={styles.secondary} key={s.id} href={home + "/" + s.id}>
        {s.closed ? "Lihat riwayat sesi" : "Lanjutkan sesi"} {s.sequence} · {s.time}{!s.closed && s.pending > 0 && <small>{s.pending} anggota belum dicatat</small>}
      </Link>)}
      {!confirming && <button className={styles.linkButton} onClick={() => {
        setConfirmCount(count); setMessage("");
      }}>Buat pertemuan tambahan</button>}
    </>}
    {(count === 0 || confirming) && <form className={styles.flow} onSubmit={event => {
      event.preventDefault();
      setMessage("");
      run(async () => {
        try {
          const result = await createSessionAction(groupId, { expectedDate: date, expectedCount: count, counted, name });
          if (result.ok) { router.push(home + "/" + result.sessionId); return; }
          setMessage(result.message);
          setConfirmCount(null);
          router.refresh();
        } catch { setMessage("Sesi belum dapat dipastikan. Muat ulang halaman untuk melihat daftar terbaru."); }
      });
    }}>
      {confirming && <p role="status">Sudah ada {count} sesi hari ini. Apakah grup memang mengadakan pertemuan ke-{count + 1}?</p>}
      <fieldset disabled={busy} className={styles.flow}>
        <legend>Jenis absensi</legend>
        <label className={styles.option}><input name="jenis" type="radio" checked={counted} onChange={() => setCounted(true)} />Dihitung untuk semester</label>
        <label className={styles.option}><input name="jenis" type="radio" checked={!counted} onChange={() => setCounted(false)} />Tidak dihitung · catatan saja</label>
        <label className={styles.field}>Nama pertemuan ({counted ? "opsional" : "wajib"})
          <input className="input" value={name} onChange={e => setName(e.target.value)} required={!counted}
            placeholder={counted ? "Nama pertemuan" : "Misalnya, Latihan Natal"} />
        </label>
        <button className={styles.primary} type="submit" disabled={!counted && !name.trim()}>
          {busy ? "Membuka…" : confirming ? "Ya, buat sesi ke-" + (count + 1) : "Mulai absensi"}
        </button>
        {confirming && <button type="button" className={styles.linkButton} onClick={() => setConfirmCount(null)}>Kembali ke sesi yang ada</button>}
      </fieldset>
    </form>}
    {message && <p className={styles.error} role="alert">{message}</p>}
  </div>;
}
