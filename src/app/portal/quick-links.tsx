"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./home.module.css";

export type Shortcut = {
  label: string;
  icon: string;
  href?: string;
  notice?: string;
  pending?: number;
  wide?: boolean;
};

export function QuickLinks({ title, items }: { title: "Member" | "Staf"; items: Shortcut[] }) {
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  if (!items.length) return null;
  return <section className={styles.section} aria-label={title}>
    <div className={styles.sectionTitle}><h2>{title}</h2>{title === "Member" && <small>Akses cepat</small>}</div>
    <div className={title === "Member" ? styles.memberGrid : styles.staffGrid}>
      {items.map(item => {
        const content = <>
          <img src={`/brand/portal/${item.icon}.webp`} alt="" width={44} height={36} />
          <span>{item.label}</span>
          {item.wide && <svg aria-hidden="true" className={styles.edge} width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 12 12 4M4 4h8v8" /></svg>}
          {!!item.pending && <b className={styles.badge} aria-label={`${item.pending} menunggu keputusan Anda`}>{item.pending}</b>}
        </>;
        const className = `${styles.tile} ${item.wide ? styles.wide : ""}`;
        return item.href
          ? <Link key={item.label} className={className} href={item.href}>{content}</Link>
          : <button key={item.label} className={className} type="button" onClick={() => setNotice({ text: item.notice ?? `${item.label} sedang dalam pengembangan.` })}>{content}</button>;
      })}
    </div>
    <div aria-live="polite" aria-atomic="true">{notice && <div className={styles.notice}>
      {notice.text}<button type="button" aria-label="Tutup pemberitahuan" onClick={() => setNotice(null)}>×</button>
    </div>}</div>
  </section>;
}
