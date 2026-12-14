"use client";
import { useState } from "react";
import { Button } from "@/hr/components/button";
import { useRouter } from "next/navigation";
import type { Result } from "@/hr/actions/common";
interface Props {
  action: (f: FormData) => Promise<Result<unknown>>;
  children: React.ReactNode;
  label?: string;
  redirectTo?: string;
  submitVariant?: "default" | "brand";
  preview?: boolean;
  resetOnSuccess?: boolean;
  submitDisabled?: boolean;
  submitHint?: string;
}
export default function ActionForm({
  action,
  children,
  label = "Simpan pengaturan",
  redirectTo,
  submitVariant = "default",
  preview = false,
  resetOnSuccess = false,
  submitDisabled = false,
  submitHint,
}: Props) {
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false),
    [result, setResult] = useState<Result<unknown> | null>(null);
  const router = useRouter();
  const submitButton = (
    <Button variant={submitVariant} type="submit" size="lg" disabled={busy || submitDisabled}>
      {busy ? "Memproses…" : preview && !reviewed ? "Pratinjau dampak" : label}
    </Button>
  );
  return (
    <form
      className="space-y-5"
      onChange={() => {
        setReviewed(false);
        if (submitHint !== undefined) setResult(null);
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || submitDisabled) return;
        const form = e.currentTarget;
        const data = new FormData(form);
        if (preview) data.set("commit", reviewed ? "yes" : "no");
        setBusy(true);
        try {
          const r = await action(data);
          setResult(r);
          if (r.ok) {
            if (preview && !reviewed) {
              setReviewed(true);
            } else if (redirectTo) router.push(redirectTo);
            else if (r.data && typeof r.data === "object" && "href" in r.data)
              router.push(String(r.data.href));
            else {
              if (resetOnSuccess) form.reset();
              router.refresh();
              setReviewed(false);
            }
          }
        } catch {
          setResult({
            ok: false,
            message: "Koneksi terputus. Silakan coba lagi.",
          });
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="space-y-5">
        {children}
      </fieldset>
      {result && (
        <p
          role="status"
          className={`rounded-xl p-3 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}
        >
          {result.message}
        </p>
      )}
      {submitHint === undefined ? submitButton : (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <span role="status" className="text-sm text-gray-600">{submitHint}</span>
          {submitButton}
        </div>
      )}
    </form>
  );
}
