"use client";
import { useState } from "react";
import { downloadAction } from "@/hr/actions/leave";
export default function Download({ id, name }: { id: string; name: string }) {
  const [message, setMessage] = useState("");
  return (
    <div>
      <button
        type="button"
        className="admin-text-action min-h-11 max-w-full text-sm font-semibold text-blue-600 [overflow-wrap:anywhere]"
        onClick={async () => {
          setMessage("Menyiapkan lampiran…");
          const r = await downloadAction(id);
          if (!r.ok || !r.data) {
            setMessage(r.message);
            return;
          }
          const b = Uint8Array.from(atob(r.data.base64), (c) =>
            c.charCodeAt(0),
          );
          const url = URL.createObjectURL(new Blob([b], { type: r.data.mime }));
          const a = document.createElement("a");
          a.href = url;
          a.download = r.data.name;
          a.click();
          URL.revokeObjectURL(url);
          setMessage("");
        }}
      >
        Unduh {name}
      </button>
      <p role="status" className="text-xs">
        {message}
      </p>
    </div>
  );
}
