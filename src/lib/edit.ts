import { closestWords, looseKey } from "./hindi";
import type { Action, PageText } from "./types";

/** The result of applying one spoken edit to a page. Nothing here talks to the network. */
export type EditResult =
  | { kind: "applied"; text: PageText; para: number; changed: string; say: string }
  /** A big change (a whole paragraph or more than one sentence) that must be confirmed with "हाँ". */
  | { kind: "confirm"; text: PageText; para: number; say: string }
  /** The word was not found; offer the closest words in that paragraph. */
  | { kind: "choose"; para: number; candidates: string[]; say: string }
  | { kind: "ask_para"; say: string }
  | { kind: "error"; say: string };

const SENTENCE = /[^।॥.?!]+[।॥.?!]?/g;

function sentences(text: string): string[] {
  return (text.match(SENTENCE) ?? []).map((s) => s.trim()).filter(Boolean);
}

/** Finds `target` in `text`: exact phrase first, then a single word that matches loosely. */
export function locate(text: string, target: string): { start: number; end: number; found: string } | null {
  const t = target.trim();
  if (!t) return null;
  const i = text.indexOf(t);
  if (i >= 0) return { start: i, end: i + t.length, found: t };
  const key = looseKey(t);
  const re = /[^\s।॥.?!,;:]+/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (looseKey(m[0]) === key) return { start: m.index, end: m.index + m[0].length, found: m[0] };
  }
  return null;
}

function tidy(s: string): string {
  return s.replace(/\s+([।॥.?!,])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

function withPara(text: PageText, i: number, value: string | null): PageText {
  const paras = [...text.paras];
  const notes = { ...text.notes };
  if (value === null) {
    paras.splice(i, 1);
    // Notes follow their paragraphs when one is removed.
    const shifted: Record<number, string> = {};
    for (const [k, v] of Object.entries(notes)) {
      const n = Number(k);
      if (n < i) shifted[n] = v;
      else if (n > i) shifted[n - 1] = v;
    }
    return { ...text, paras, notes: shifted };
  }
  paras[i] = value;
  return { ...text, paras, notes };
}

/** Which paragraph a command means: the one it names, else the one in focus, else the only one containing the word. */
function pickPara(text: PageText, a: { para?: number; target?: string }, focus: number | null): number | null {
  if (a.para !== undefined) return a.para >= 0 && a.para < text.paras.length ? a.para : -1;
  if (a.target) {
    const hits = text.paras.map((p, i) => (locate(p, a.target!) ? i : -1)).filter((i) => i >= 0);
    if (focus !== null && hits.includes(focus)) return focus;
    if (hits.length >= 1) return hits[0];
  }
  return focus;
}

export function applyAction(text: PageText, a: Action, focus: number | null): EditResult {
  if (a.type === "replace" || a.type === "delete_word" || a.type === "insert_after") {
    const i = pickPara(text, a, focus);
    if (i === -1) return { kind: "error", say: "यह पैराग्राफ इस पन्ने पर नहीं है" };
    if (i === null) {
      // The word is nowhere on the page: offer close matches from the whole page.
      const all = text.paras.join(" ");
      const candidates = closestWords(all, a.target);
      if (!candidates.length) return { kind: "error", say: `${a.target} इस पन्ने पर नहीं मिला` };
      const para = text.paras.findIndex((p) => locate(p, candidates[0]));
      return { kind: "choose", para, candidates, say: `${a.target} नहीं मिला। इनमें से कौन सा?` };
    }
    const p = text.paras[i];
    const hit = locate(p, a.target);
    if (!hit) {
      const candidates = closestWords(p, a.target);
      if (!candidates.length) return { kind: "error", say: `${a.target} इस पैराग्राफ में नहीं मिला` };
      return { kind: "choose", para: i, candidates, say: `${a.target} नहीं मिला। इनमें से कौन सा?` };
    }
    let next: string;
    let changed: string;
    let say: string;
    if (a.type === "replace") {
      next = p.slice(0, hit.start) + a.value + p.slice(hit.end);
      changed = a.value;
      say = `${hit.found} को ${a.value} कर दिया`;
    } else if (a.type === "delete_word") {
      next = tidy(p.slice(0, hit.start) + p.slice(hit.end));
      changed = "";
      say = `${hit.found} हटा दिया`;
    } else {
      next = p.slice(0, hit.end) + " " + a.value + p.slice(hit.end);
      changed = a.value;
      say = `${hit.found} के बाद ${a.value} जोड़ दिया`;
    }
    const uncertain = text.uncertain.filter((w) => looseKey(w) !== looseKey(hit.found));
    return { kind: "applied", text: { ...withPara(text, i, next), uncertain }, para: i, changed, say };
  }

  if (a.type === "delete_sentence" || a.type === "delete_para") {
    const i = pickPara(text, a, focus);
    if (i === -1) return { kind: "error", say: "यह पैराग्राफ इस पन्ने पर नहीं है" };
    if (i === null) return { kind: "ask_para", say: "कौन सा पैराग्राफ?" };
    if (a.type === "delete_para") {
      return { kind: "confirm", text: withPara(text, i, null), para: i, say: `पैराग्राफ ${i + 1} पूरा हटा दूँ?` };
    }
    const parts = sentences(text.paras[i]);
    if (parts.length <= 1) {
      return { kind: "confirm", text: withPara(text, i, null), para: i, say: `इसमें एक ही वाक्य है। पूरा पैराग्राफ हटा दूँ?` };
    }
    const kept = a.which === "last" ? parts.slice(0, -1) : parts.slice(1);
    return {
      kind: "applied",
      text: withPara(text, i, kept.join(" ")),
      para: i,
      changed: "",
      say: a.which === "last" ? `पैराग्राफ ${i + 1} का आखिरी वाक्य हटा दिया` : `पैराग्राफ ${i + 1} का पहला वाक्य हटा दिया`,
    };
  }

  return { kind: "error", say: "यह बदलाव नहीं हो सकता" };
}

/** Saves a spoken explanation under a paragraph (appending if one exists). */
export function addNote(text: PageText, para: number, note: string): PageText {
  const prev = text.notes[para];
  return { ...text, notes: { ...text.notes, [para]: prev ? `${prev} ${note}`.trim() : note.trim() } };
}
