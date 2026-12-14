"use client";

import { useEffect, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";
import { checkInQrAction } from "@/app/portal/absensi-anggota/qr-actions";

type Phase = "idle" | "camera" | "image" | "saving";

export function Scanner() {
  const preview = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const controls = useRef<IScannerControls | null>(null);
  const generation = useRef(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState({ ok: true, message: "" });

  function releaseCamera() {
    controls.current?.stop();
    controls.current = null;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
  }

  useEffect(() => {
    setReady(true);
    return () => { generation.current++; releaseCamera(); };
  }, []);

  function fail(message: string) {
    releaseCamera();
    setPhase("idle");
    setNotice({ ok: false, message });
  }

  async function submit(payload: string, request: number) {
    if (request !== generation.current) return;
    const saving = ++generation.current;
    releaseCamera();
    if (!payload.startsWith("eunike:qr:")) {
      fail("Kode ini bukan QR kehadiran Eunike. Pilih kode untuk pertemuan Anda.");
      return;
    }
    setPhase("saving");
    setNotice({ ok: true, message: "Memeriksa kehadiran…" });
    try {
      const result = await checkInQrAction(payload);
      if (saving === generation.current) { setNotice(result); setPhase("idle"); }
    } catch {
      if (saving === generation.current) fail("Hasil pencatatan belum dapat dipastikan. Periksa koneksi lalu ulangi pemindaian.");
    }
  }

  async function openCamera() {
    const request = ++generation.current;
    setPhase("camera");
    setNotice({ ok: true, message: "Arahkan kamera ke QR pertemuan." });
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        fail("Kamera tidak tersedia. Buka portal melalui HTTPS atau pilih gambar QR.");
        return;
      }
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (request !== generation.current) return;
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (request !== generation.current || !preview.current) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media;
      const scanner = await new BrowserQRCodeReader().decodeFromStream(media, preview.current, result => {
        if (result) void submit(result.getText(), request);
      });
      if (request === generation.current) controls.current = scanner;
      else scanner.stop();
    } catch (error) {
      if (request !== generation.current) return;
      fail(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Izin kamera belum diberikan. Izinkan kamera atau pilih gambar QR."
        : "Kamera tidak dapat dibuka. Pilih gambar QR atau coba lagi.");
    }
  }

  async function scanImage(file: File) {
    const request = ++generation.current;
    if (file.size > 12 * 1024 * 1024) { fail("Pilih gambar berukuran maksimal 12 MB."); return; }
    setPhase("image");
    setNotice({ ok: true, message: "Membaca gambar QR…" });
    const url = URL.createObjectURL(file);
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (request !== generation.current) return;
      const result = await new BrowserQRCodeReader().decodeFromImageUrl(url);
      await submit(result.getText(), request);
    } catch {
      if (request === generation.current) fail("QR belum terbaca. Pilih gambar yang menampilkan seluruh kode dengan jelas.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return <section className="card grid gap-4">
    <p>Pindai QR pertemuan untuk mencatat kehadiran dengan akun yang sedang Anda gunakan.</p>
    <video ref={preview} autoPlay muted playsInline aria-label="Pratinjau kamera"
      className={phase === "camera" ? "aspect-square w-full rounded-2xl bg-black object-cover" : "hidden"} />
    {phase === "camera"
      ? <button type="button" className="btn-outline" onClick={() => {
          generation.current++; releaseCamera(); setPhase("idle"); setNotice({ok:true,message:"Kamera ditutup."});
        }}>Tutup kamera</button>
      : <button type="button" className="btn" disabled={!ready || phase !== "idle"} onClick={openCamera}>Buka kamera</button>}
    <label className="grid gap-1.5 text-sm font-semibold">Pilih gambar QR
      <input type="file" accept="image/png,image/jpeg,image/webp" disabled={!ready || phase !== "idle"} className="input"
        onChange={event => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void scanImage(file);
        }} />
    </label>
    <p role="status" aria-live="polite" aria-atomic="true" className={notice.ok ? "text-brand" : "font-semibold text-red-800"}>{notice.message}</p>
  </section>;
}
