"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseCommand } from "@/lib/commands";
import { addNote, applyAction, type EditResult } from "@/lib/edit";
import { looseKey } from "@/lib/hindi";
import { HELP, T, type Lang } from "@/lib/i18n";
import type { Action, Page, PageText } from "@/lib/types";
import { useVoice } from "@/lib/useVoice";
import LangSwitch from "./LangSwitch";

type Pending =
  | { kind: "confirm"; result: Extract<EditResult, { kind: "confirm" }> }
  | { kind: "choose"; action: Action; para: number; candidates: string[] };

type Glow = { para: number; word: string } | null;

/**
 * The review screen. The writer speaks; each instruction is applied at once, shown in green,
 * and said back. "वापस करो" undoes it. Only big deletions ask first.
 */
export default function Review({
  page,
  prevId,
  nextId,
  aiKey,
  lang,
}: {
  page: Page;
  prevId: string | null;
  nextId: string | null;
  aiKey: boolean;
  lang: Lang;
}) {
  const t = T[lang];
  const router = useRouter();
  const [text, setText] = useState<PageText>({ paras: page.paras, notes: page.notes, uncertain: page.uncertain });
  const [focus, setFocus] = useState<number | null>(page.paras.length === 1 ? 0 : null);
  const [history, setHistory] = useState<PageText[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [note, setNote] = useState<{ para: number; words: string[] } | null>(null);
  const [heard, setHeard] = useState("");
  const [said, setSaid] = useState("");
  const [glow, setGlow] = useState<Glow>(null);
  const [status, setStatus] = useState(page.status);
  const [saveError, setSaveError] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [started, setStarted] = useState(false);
  const busy = useRef(false);
  const photoRef = useRef<HTMLElement>(null);

  // Keep the photo roughly in step with the paragraph being checked.
  useEffect(() => {
    const el = photoRef.current;
    if (!el || focus === null || el.scrollHeight <= el.clientHeight) return;
    const share = text.paras.length > 1 ? focus / (text.paras.length - 1) : 0;
    el.scrollTo({ top: share * (el.scrollHeight - el.clientHeight) });
  }, [focus, text.paras.length]);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  const save = useCallback(
    async (patch: Partial<Page>) => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const r = await fetch(`/api/pages/${page.id}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(patch),
          });
          if (r.ok) {
            setSaveError(false);
            return true;
          }
        } catch {}
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
      setSaveError(true);
      return false;
    },
    [page.id],
  );

  const commit = useCallback(
    (next: PageText, para: number, word: string) => {
      setHistory((h) => [...h.slice(-49), text]);
      setText(next);
      setFocus(para);
      setGlow({ para, word });
      setTimeout(() => setGlow(null), 3000);
      void save(next);
    },
    [text, save],
  );

  const voice = useVoice((h) => void onHeard(h.text, h.confidence));
  const reply = useCallback(
    async (s: string) => {
      setSaid(s);
      await voice.speak(s);
    },
    [voice],
  );

  function handleEdit(result: EditResult, action: Action) {
    switch (result.kind) {
      case "applied": {
        const word = action.type === "replace" || action.type === "insert_after" ? action.value : "";
        commit(result.text, result.para, word);
        return reply(result.say);
      }
      case "confirm":
        setPending({ kind: "confirm", result });
        setFocus(result.para);
        return reply(result.say);
      case "choose":
        setPending({ kind: "choose", action, para: result.para, candidates: result.candidates });
        setFocus(result.para);
        return reply(`${result.say} ${result.candidates.map((c, i) => `${i + 1}, ${c}`).join("। ")}`);
      case "ask_para":
      case "error":
        return reply(result.say);
    }
  }

  async function goTo(id: string | null, msg: string) {
    if (!id) return reply(msg);
    voice.stop();
    router.push(`/pages/${id}`);
  }

  async function act(a: Action) {
    // Answers to a question the app just asked.
    if (pending) {
      if (a.type === "yes" && pending.kind === "confirm") {
        setPending(null);
        commit(pending.result.text, Math.max(0, Math.min(pending.result.para, pending.result.text.paras.length - 1)), "");
        return reply("हटा दिया");
      }
      if (a.type === "choose" && pending.kind === "choose") {
        const word = pending.candidates[a.index];
        if (!word) return reply("यह नंबर नहीं है। फिर से बताइए");
        setPending(null);
        const retry = { ...pending.action, target: word, para: pending.para } as Action;
        return handleEdit(applyAction(text, retry, focus), retry);
      }
      if (a.type === "no" || a.type === "yes") {
        setPending(null);
        return reply("ठीक है, कुछ नहीं बदला");
      }
      setPending(null); // A new instruction replaces the open question.
    }

    switch (a.type) {
      case "replace":
      case "delete_word":
      case "delete_sentence":
      case "delete_para":
      case "insert_after":
        return handleEdit(applyAction(text, a, focus), a);
      case "focus":
        if (a.para < 0 || a.para >= text.paras.length) return reply("यह पैराग्राफ इस पन्ने पर नहीं है");
        setFocus(a.para);
        return reply(`पैराग्राफ ${a.para + 1}`);
      case "note_start": {
        const para = a.para ?? focus;
        if (para === null || para < 0 || para >= text.paras.length) return reply("कौन से पैराग्राफ का अर्थ? पैराग्राफ का नंबर बोलिए");
        setFocus(para);
        setNote({ para, words: [] });
        return reply("बोलिए। पूरा होने पर बस कहिए");
      }
      case "read_aloud": {
        const para = a.para ?? focus ?? 0;
        const p = text.paras[para];
        if (!p) return reply("यह पैराग्राफ नहीं है");
        setFocus(para);
        return reply(p);
      }
      case "undo": {
        const last = history[history.length - 1];
        if (!last) return reply("वापस करने को कुछ नहीं है");
        setHistory((h) => h.slice(0, -1));
        setText(last);
        void save(last);
        return reply("पहले जैसा कर दिया");
      }
      case "next_page":
        return goTo(nextId, "यह आखिरी पन्ना है");
      case "prev_page":
        return goTo(prevId, "यह पहला पन्ना है");
      case "done":
        setStatus("done");
        await save({ ...text, status: "done" });
        if (nextId) {
          await reply("पन्ना पूरा हुआ। अगला पन्ना");
          return goTo(nextId, "");
        }
        return reply("पन्ना पूरा हुआ। यह आखिरी पन्ना था");
      case "stop":
        voice.stop();
        return;
      default:
        return reply("अभी कोई सवाल नहीं पूछा था");
    }
  }

  async function onHeard(spoken: string, confidence: number) {
    if (confidence === -1) return setSaid("माइक की अनुमति नहीं मिली। ब्राउज़र में माइक चालू कीजिए।");
    if (confidence === -2) return reply("जब तैयार हों, माइक दबाइए");
    if (!spoken || busy.current) return;
    busy.current = true;
    try {
      setHeard(spoken);
      const parsed = parseCommand(spoken);

      // While recording a meaning, everything is the note until "बस".
      if (note) {
        if (parsed?.type === "note_end" || parsed?.type === "stop") {
          const words = note.words.join(" ").trim();
          setNote(null);
          if (!words) return void reply("कुछ नहीं जुड़ा");
          commit(addNote(text, note.para, words), note.para, "");
          return void reply(`पैराग्राफ ${note.para + 1} का अर्थ जुड़ गया`);
        }
        setNote({ ...note, words: [...note.words, spoken] });
        return void voice.listenAgain();
      }

      if (confidence > 0 && confidence < 0.35 && !parsed) {
        return void reply("आवाज़ साफ़ नहीं आई, फिर से बोलिए");
      }

      let action = parsed;
      if (!action && aiKey) {
        try {
          const r = await fetch("/api/intent", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ spoken, paras: text.paras, focus }),
          });
          const j = await r.json();
          action = j.action ?? null;
        } catch {
          action = null;
        }
      }
      if (!action) {
        setShowHelp(true);
        return void reply(aiKey ? "समझ नहीं आया, फिर से बोलिए" : "समझ नहीं आया। ऐसे बोलिए: करोणो की जगह करोड़ों लिखो");
      }
      await act(action);
    } finally {
      busy.current = false;
    }
  }

  const uncertainKeys = new Set(text.uncertain.map(looseKey));
  const listening = voice.state === "listening";

  /** "काम शुरू करें": say what this page needs, then listen. Browsers only allow speech after a tap, so this runs on one. */
  function startWork() {
    setStarted(true);
    const n = text.uncertain.length;
    const which = page.pageNo ? `पन्ना ${page.pageNo}` : "यह पन्ना";
    const doubt = n === 0 ? "किसी शब्द पर शक नहीं है" : n === 1 ? "एक शब्द पर शक है" : `${n} शब्दों पर शक है`;
    const summary = `${which} तैयार है, ${doubt}। बोलिए।`;
    setSaid(summary);
    voice.beginWith(summary);
  }

  function toggleMic() {
    if (!started) return startWork();
    if (voice.active()) voice.stop();
    else voice.begin();
  }

  return (
    <main className="review">
      <header className="rhead">
        <Link href="/pages" className="back">{t.pagesBack}</Link>
        <div className="rtitle">
          <b>{page.notebook}</b>
          {page.pageNo ? ` · ${t.pageN(page.pageNo)}` : ""}
          {status === "done" && <span className="chip ok">{t.done}</span>}
        </div>
        <div className="rnav">
          {prevId && <Link href={`/pages/${prevId}`} aria-label={t.prevPage}>‹</Link>}
          {nextId && <Link href={`/pages/${nextId}`} aria-label={t.nextPage}>›</Link>}
          <LangSwitch lang={lang} />
        </div>
      </header>

      <div className={`rbody ${page.image ? "" : "solo"}`}>
        {page.image && (
          <figure className="photo" ref={photoRef}>
            <button type="button" onClick={() => setZoom(true)} aria-label={t.enlargeLabel}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={page.image} alt={t.photoAlt} />
              <span className="zoomtag">{t.enlarge}</span>
            </button>
          </figure>
        )}
        <section className="text">
          {page.title && <h2>{page.title}</h2>}
          {text.paras.length === 0 && <p className="muted">{t.noText}</p>}
          {text.paras.map((p, i) => (
            <div
              key={i}
              className={`para ${focus === i ? "focus" : ""} ${pending?.kind === "confirm" && pending.result.para === i ? "doomed" : ""}`}
              onClick={() => setFocus(i)}
            >
              <span className="pno">{i + 1}</span>
              <p>
                <Words text={p} glow={glow?.para === i ? glow.word : ""} uncertain={uncertainKeys} choose={pending?.kind === "choose" && pending.para === i ? pending.candidates : []} />
              </p>
              {text.notes[i] && <aside className="note">{t.meaning} {text.notes[i]}</aside>}
              {note?.para === i && <aside className="note live">{t.meaning} {note.words.join(" ") || "…"}</aside>}
            </div>
          ))}
        </section>
      </div>

      <footer className="voicebar">
        {pending && (
          <div className="ask">
            {pending.kind === "confirm" ? (
              <>
                <button className="btn big danger" onClick={() => void act({ type: "yes" })}>{t.yesDelete}</button>
                <button className="btn big" onClick={() => void act({ type: "no" })}>{t.no}</button>
              </>
            ) : (
              pending.candidates.map((c, i) => (
                <button key={c} className="btn big" onClick={() => void act({ type: "choose", index: i })}>
                  {i + 1}. {c}
                </button>
              ))
            )}
          </div>
        )}
        {showHelp && (
          <div className="helpcard" id="voice-help">
            <div className="t">{t.helpTitle}</div>
            <ul>
              {HELP.map((h) => (
                <li key={h.say}>
                  <b lang="hi">{h.say}</b>
                  {t.showRoman && <span className="roman"> “{h.roman}”</span>}
                  <span className="gloss" lang="en"> — {h.does}</span>
                </li>
              ))}
            </ul>
            <p className="muted">{t.helpEnglish}</p>
            {!aiKey && <p className="muted">{t.noKeyHelp}</p>}
          </div>
        )}
        {!started && !pending && (
          <div className="startwork">
            <button className="btn big ok" onClick={startWork}>
              {t.start}
            </button>
            <span className="hint">
              {t.startHint} <b lang="hi">पैराग्राफ एक</b>
              {t.showRoman && <span className="roman"> (“paragraph ek”)</span>}
            </span>
          </div>
        )}
        <div className="voicerow">
          <button
            className={`mic ${listening ? "on" : ""} ${voice.state === "speaking" ? "talk" : ""}`}
            onClick={toggleMic}
            aria-label={voice.active() ? t.micOff : t.micOn}
          >
            {listening ? <Wave /> : voice.state === "speaking" ? <SpeakerIcon /> : <MicIcon />}
          </button>
          <div className="heard" aria-live="polite">
            <div className="label">
              {voice.state === "unsupported"
                ? t.unsupported
                : listening
                  ? note
                    ? t.listeningNote
                    : t.listening
                  : voice.state === "speaking"
                    ? t.speaking
                    : t.idle}
            </div>
            {said ? <div className="said">{said}</div> : null}
            <div className="line">{t.heard} {voice.interim || heard || "—"}</div>
            {saveError && <div className="line warn">{t.saveError}</div>}
          </div>
          <div className="side">
            <button
              className={`iconbtn ${showHelp ? "on" : ""}`}
              onClick={() => setShowHelp((s) => !s)}
              aria-expanded={showHelp}
              aria-controls="voice-help"
              aria-label={t.whatToSay}
            >
              ?
            </button>
            <button className="btn" disabled={!history.length} onClick={() => void act({ type: "undo" })} aria-label={t.undo}>
              ↶<span className="bl">{t.undoShort}</span>
            </button>
            <button className="btn ok" onClick={() => void act({ type: "done" })}>{t.doneBtn}</button>
          </div>
        </div>
      </footer>

      {zoom && page.image && (
        <div className="zoom" role="dialog" aria-label={t.photoAlt} onClick={() => setZoom(false)}>
          <button className="close" onClick={() => setZoom(false)} aria-label={t.close}>✕</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={page.image} alt={t.photoAlt} />
        </div>
      )}
    </main>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

function Wave() {
  return (
    <span className="wave" aria-hidden="true">
      <i /><i /><i /><i /><i />
    </span>
  );
}

/** Paragraph text with the just-changed words in green, uncertain words in yellow and choices numbered. */
function Words({ text, glow, uncertain, choose }: { text: string; glow: string; uncertain: Set<string>; choose: string[] }) {
  if (glow) {
    const i = text.indexOf(glow);
    if (i >= 0) {
      return (
        <>
          <Words text={text.slice(0, i)} glow="" uncertain={uncertain} choose={choose} />
          <mark className="glow">{glow}</mark>
          <Words text={text.slice(i + glow.length)} glow="" uncertain={uncertain} choose={choose} />
        </>
      );
    }
  }
  return (
    <>
      {text.split(/(\s+)/).map((w, i) => {
        const bare = w.replace(/[।॥.?!,;:]/g, "");
        const pick = choose.indexOf(bare);
        if (pick >= 0) return <mark key={i} className="pick">{w}<sup>{pick + 1}</sup></mark>;
        if (bare && uncertain.has(looseKey(bare))) return <mark key={i} className="unsure">{w}</mark>;
        return <span key={i}>{w}</span>;
      })}
    </>
  );
}
