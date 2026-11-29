"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Reads (or re-reads) a photographed page. Shows "key not set" clearly when there is no AI key. */
export default function Retry({ id, error }: { id: string; error?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(error ?? "");
  async function read() {
    setBusy(true);
    setMsg("");
    const r = await fetch(`/api/pages/${id}/read`, { method: "POST" }).catch(() => null);
    const j = await r?.json().catch(() => null);
    setBusy(false);
    if (r?.ok) router.refresh();
    else setMsg(j?.error ?? "नेटवर्क की गड़बड़ी");
  }
  return (
    <div className="retry">
      {msg && <p className="warn">{msg === "key not set" ? "AI key not set — फोटो पढ़ने के लिए ANTHROPIC_API_KEY चाहिए।" : `पढ़ा नहीं गया: ${msg}`}</p>}
      <button className="btn big" onClick={read} disabled={busy}>{busy ? "पढ़ रहे हैं…" : "पन्ना पढ़ें"}</button>
    </div>
  );
}
