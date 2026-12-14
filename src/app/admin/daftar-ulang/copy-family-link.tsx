"use client";

import { useState } from "react";
import { btnGhost, inputCls } from "../ui";

export function CopyFamilyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");

  async function copyLink() {
    const link = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setManualLink("");
    } catch {
      setCopied(false);
      setManualLink(link);
    }
  }

  return <div className="space-y-2">
    <button type="button" onClick={copyLink} className={btnGhost}>Salin tautan keluarga</button>
    {copied && <p role="status">Tautan keluarga tersalin.</p>}
    {manualLink && <label className="block">Salin alamat ini untuk dibagikan kepada keluarga.
      <input className={inputCls} readOnly value={manualLink} onFocus={event => event.target.select()} />
    </label>}
  </div>;
}
