"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { T, type Lang } from "@/lib/i18n";

/** Reads (or re-reads) a photographed page. Shows "key not set" clearly when there is no AI key. */
export default function Retry({ id, error, lang }: { id: string; error?: string; lang: Lang }) {
  const t = T[lang];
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
    else setMsg(j?.error ?? t.network);
  }
  return (
    <div className="retry">
      {msg && <p className="warn">{msg === "key not set" ? t.noKeyRead : t.readFailed(msg)}</p>}
      <button className="btn big" onClick={read} disabled={busy}>{busy ? t.reading : t.readPage}</button>
    </div>
  );
}
