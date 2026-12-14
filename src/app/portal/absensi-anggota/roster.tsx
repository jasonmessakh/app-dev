"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { GuestChange, ParticipantKind, readSession, saveAttendance } from "@/lib/member-attendance";
import { saveEntriesAction } from "./actions";
import { home, kindLabels } from "./display";
import styles from "./attendance.module.css";

type RosterData = Awaited<ReturnType<typeof readSession>>;
type Entry = RosterData["entries"][number];
type Change = Parameters<typeof saveAttendance>[2][number];

function changed(original: Entry, current: Entry) {
  return original.present !== current.present || original.note !== current.note || original.reasonId !== current.reasonId;
}

export function Roster({ session, entries, reasons, links, guests }: RosterData) {
  const [draft, setDraft] = useState(entries);
  const originalGuests = new Map(guests.map(guest => [guest.childProfileId,guest.name]));
  const [guestNames, setGuestNames] = useState<Record<string,string>>(() => Object.fromEntries(originalGuests));
  const [confirmed, setConfirmed] = useState<Record<string,boolean>>({});
  const [error, setError] = useState("");
  const [busy, run] = useTransition();
  const router = useRouter();
  const present = draft.filter(e => e.present === true).length;
  const absent = draft.filter(e => e.present === false).length;
  const byId = new Map(draft.map(row => [row.profileId,row]));
  function parentPresent(childId: string) {
    return links.some(link => link.childProfileId === childId && byId.get(link.companionProfileId)?.present === true);
  }
  function allowsGuest(child: Entry) {
    return Boolean(child.familyId && child.present === true && !parentPresent(child.profileId));
  }

  function update(profileId: string, values: Partial<Entry>) {
    setDraft(current => current.map(row => row.profileId === profileId ? { ...row, ...values } : row));
  }

  function save() {
    const changes: Change[] = [];
    const guestChanges: GuestChange[] = [];
    draft.forEach((row, index) => {
      if (row.present !== null && changed(entries[index], row)) {
        changes.push({ profileId: row.profileId, version: row.version, present: row.present,
          note: row.present ? row.note : null, reasonId: row.present ? null : row.reasonId });
      }
    });
    for (const child of draft.filter(row => row.kind === "child")) {
      const id = child.profileId;
      const original = originalGuests.get(id) ?? null;
      const name = allowsGuest(child) ? guestNames[id]?.trim() || null : null;
      if (original === name) continue;
      if (original !== null && !confirmed[id]) {
        setError("Konfirmasikan koreksi pendamping lain untuk " + child.name + ".");
        return;
      }
      guestChanges.push({childProfileId:id,childVersion:child.version,name,confirmCorrection:confirmed[id] === true});
    }
    setError("");
    run(async () => {
      try {
        if (changes.length || guestChanges.length) {
          const result = await saveEntriesAction(session.id, changes, guestChanges);
          if (!result.ok) { setError(result.message); return; }
        }
        router.push(home + "/" + session.id + "?hasil=ringkasan");
      } catch { setError("Status penyimpanan belum dapat dipastikan. Periksa data terbaru sebelum mencoba kembali."); }
    });
  }

  function person(row: Entry, label = "") {
    return <fieldset className={styles.participant} key={row.profileId} disabled={busy} aria-label={[label,row.name].filter(Boolean).join(" · ")}>
      <div className={styles.rowTitle}><strong>{label && label + " · "}{row.name}</strong>
        {row.present === null && <small>Belum dicatat</small>}
      </div>
      <div className={styles.choices}>
        {[true, false].map(value => <button key={String(value)} type="button" aria-pressed={row.present === value}
          onClick={() => { if (row.present !== value) update(row.profileId, { present: value, note: null, reasonId: null }); }}>
          {value ? "Hadir" : "Tidak hadir"}
        </button>)}
      </div>
      {row.present !== null && <details className={styles.details} key={String(row.present)}>
        <summary>{row.present ? (row.note ? "Lihat catatan" : "Tambah catatan") : (row.reasonId ? "Lihat alasan" : "Pilih alasan")} (opsional)</summary>
        {row.present ? <label className={styles.field}>Catatan kehadiran
          <textarea className="input" rows={2} value={row.note ?? ""} placeholder="Misalnya, terlambat 10 menit"
            onChange={e => update(row.profileId, { note: e.target.value || null })} />
        </label> : <label className={styles.field}>Alasan tidak hadir
          <select className="input" value={row.reasonId ?? ""} onChange={e => update(row.profileId, { reasonId: e.target.value || null })}>
            <option value="">Tanpa alasan</option>
            {row.reasonId && !reasons.some(reason => reason.id === row.reasonId) && <option value={row.reasonId}>{row.reasonLabel}</option>}
            {reasons.map(reason => <option value={reason.id} key={reason.id}>{reason.label}</option>)}
          </select>
        </label>}
      </details>}
    </fieldset>;
  }

  function family(child: Entry) {
    const id = child.profileId;
    const original = originalGuests.get(id);
    const eligible = allowsGuest(child);
    const correction = original !== undefined && (!eligible || original !== (guestNames[id] ?? "").trim());
    return <section key={id} className={styles.card} aria-label={"Keluarga " + child.name}>
      <h2>Keluarga {child.name}</h2>
      {person(child, "Anak")}
      {links.filter(link => link.childProfileId === id).map(link => {
        const parent = byId.get(link.companionProfileId);
        if (!parent) return null;
        const siblings = links.filter(other => other.companionProfileId === parent.profileId && other.childProfileId !== id)
          .map(other => byId.get(other.childProfileId)?.name).filter(Boolean);
        return <div key={parent.profileId}>
          {person(parent,parent.kind === "teacher" ? link.role + " · Guru" : link.role)}
          {siblings.length > 0 && <p className={styles.meta}>Catatan {link.role.toLowerCase()} ini juga berlaku untuk {siblings.join(", ")}.</p>}
        </div>;
      })}
      {!child.familyId && <p className={styles.meta}>Hubungan keluarga perlu diperiksa oleh Admin.</p>}
      {eligible && <label className={styles.field}>Nama pendamping lain (opsional)
        <input className="input" maxLength={160} disabled={busy} value={guestNames[id] ?? ""}
          onChange={event => { setGuestNames({...guestNames,[id]:event.target.value}); setConfirmed({...confirmed,[id]:false}); }} />
      </label>}
      {correction && <label className={styles.option}><input type="checkbox" disabled={busy} checked={confirmed[id] ?? false}
        onChange={event => setConfirmed({...confirmed,[id]:event.target.checked})} />
        {eligible && guestNames[id]?.trim() ? "Konfirmasikan penggantian " : "Konfirmasikan penghapusan "}
        pendamping {original} untuk {child.name}.
      </label>}
    </section>;
  }

  return <form onSubmit={event => { event.preventDefault(); save(); }}>
    <p className={styles.progress} aria-live="polite">{present} hadir · {absent} tidak hadir · {entries.length - present - absent} belum dicatat</p>
    {draft.length === 0 && <p className={styles.card}>Daftar peserta untuk sesi ini kosong.</p>}
    {session.policy?.trackCompanions && draft.filter(row => row.kind === "child").map(family)}
    {session.policy ? (Object.keys(kindLabels) as ParticipantKind[]).map(kind => {
      if (session.policy?.trackCompanions && (kind === "child" || kind === "companion")) return null;
      const rows = draft.filter(row => row.kind === kind);
      return rows.length > 0 && <section key={kind}><h2 className={styles.sectionTitle}>{kindLabels[kind]}</h2>{rows.map(row => person(row))}</section>;
    }) : draft.map(row => person(row))}
    {error && <div role="alert" className={styles.error}>{error}
      <button type="button" className={styles.linkButton} onClick={() => {
        setDraft(entries); setGuestNames(Object.fromEntries(originalGuests)); setConfirmed({}); setError(""); router.refresh();
      }}>Buang perubahan lokal dan muat data terbaru</button>
    </div>}
    <button type="submit" disabled={busy} className={styles.primary}>{busy ? "Menyimpan…" : "Simpan absensi"}</button>
  </form>;
}
