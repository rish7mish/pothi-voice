"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useVoice } from "@/lib/useVoice";

/** Shrinks a phone photo to at most 2000px so uploads are quick on a home connection. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("resize failed"))), "image/jpeg", 0.85));
}

type Item = { id?: string; name: string; state: "sending" | "reading" | "ready" | "failed"; note?: string };

export default function AddPage({ notebooks, aiKey }: { notebooks: string[]; aiKey: boolean }) {
  const [notebook, setNotebook] = useState(notebooks[notebooks.length - 1] ?? "मेरी कॉपी");
  const [items, setItems] = useState<Item[]>([]);
  const [mode, setMode] = useState<"photo" | "speak">("photo");
  const [spoken, setSpoken] = useState<string[]>([]);
  const camera = useRef<HTMLInputElement>(null);
  const voice = useVoice(({ text }) => {
    if (text) setSpoken((s) => [...s, text]);
    voice.listenAgain();
  });

  const set = (i: number, patch: Partial<Item>) => setItems((all) => all.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function add(file: File) {
    const index = items.length;
    setItems((all) => [...all, { name: `फोटो ${index + 1}`, state: "sending" }]);
    try {
      const fd = new FormData();
      fd.append("file", await shrink(file), "page.jpg");
      fd.append("notebook", notebook);
      const r = await fetch("/api/pages", { method: "POST", body: fd });
      const page = await r.json();
      if (!r.ok) throw new Error(page.error);
      set(index, { id: page.id, state: aiKey ? "reading" : "failed", note: aiKey ? undefined : "सेव हुई। AI key not set, इसलिए अभी पढ़ी नहीं गई।" });
      if (!aiKey) return;
      const read = await fetch(`/api/pages/${page.id}/read`, { method: "POST" });
      const j = await read.json().catch(() => ({}));
      set(index, read.ok ? { state: "ready" } : { state: "failed", note: j.error ?? "पढ़ा नहीं गया" });
    } catch (e) {
      set(index, { state: "failed", note: (e as Error).message || "सेव नहीं हुई" });
    }
  }

  async function saveSpoken() {
    const text = spoken.join("\n").trim();
    if (!text) return;
    voice.stop();
    const r = await fetch("/api/pages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ notebook, text }),
    });
    const page = await r.json();
    if (r.ok) {
      setSpoken([]);
      setItems((all) => [...all, { id: page.id, name: "बोला हुआ पन्ना", state: "ready" }]);
    }
  }

  return (
    <div className="add">
      <label className="nb">
        कॉपी का नाम
        <input value={notebook} onChange={(e) => setNotebook(e.target.value)} list="notebooks" />
        <datalist id="notebooks">{notebooks.map((n) => <option key={n} value={n} />)}</datalist>
      </label>

      <div className="tabs">
        <button className={mode === "photo" ? "on" : ""} onClick={() => setMode("photo")}>📷 फोटो</button>
        <button className={mode === "speak" ? "on" : ""} onClick={() => setMode("speak")}>🎙 बोलकर लिखें</button>
      </div>

      {mode === "photo" ? (
        <>
          <button className="snap" onClick={() => camera.current?.click()}>
            <span>📷</span>फोटो खींचें
          </button>
          <input
            ref={camera}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void add(f);
            }}
          />
          {!aiKey && <p className="warn small">AI key not set: फोटो सेव होगी, पर पढ़ी तभी जाएगी जब key लगेगी।</p>}
        </>
      ) : (
        <div className="dictate">
          <p className="muted">पन्ना बोलकर लिखिए। हर बार रुकने पर नया पैराग्राफ बनेगा।</p>
          <button className={`mic ${voice.state === "listening" ? "on" : ""}`} onClick={() => (voice.active() ? voice.stop() : voice.begin())}>
            🎙
          </button>
          <div className="spoken">
            {spoken.map((s, i) => <p key={i}>{s}</p>)}
            {voice.interim && <p className="muted">{voice.interim}</p>}
          </div>
          <button className="btn big ok" disabled={!spoken.length} onClick={saveSpoken}>✓ पन्ना सेव करें</button>
        </div>
      )}

      <ul className="added">
        {items.map((it, i) => (
          <li key={i}>
            <span>{it.name}</span>
            <span className={`chip ${it.state === "ready" ? "done" : it.state === "failed" ? "error" : "waiting"}`}>
              {it.state === "sending" ? "सेव हो रही है…" : it.state === "reading" ? "पढ़ रहे हैं…" : it.state === "ready" ? "तैयार" : "रुका"}
            </span>
            {it.note && <small className="muted">{it.note}</small>}
            {it.id && it.state === "ready" && <Link href={`/pages/${it.id}`}>जाँचें →</Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}
