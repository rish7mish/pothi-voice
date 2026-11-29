import "server-only";
import type { Action } from "./types";

/**
 * The two places the app uses an AI model. Both need ANTHROPIC_API_KEY;
 * without it they throw KeyNotSet and the screen says "key not set".
 */

export class KeyNotSet extends Error {
  constructor() {
    super("key not set");
  }
}

export const hasKey = () => Boolean(process.env.ANTHROPIC_API_KEY?.trim());
const model = () => process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-5-5";

async function ask(content: unknown[], system: string, maxTokens: number): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new KeyNotSet();
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: model(), max_tokens: maxTokens, system, messages: [{ role: "user", content }] }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message || `AI request failed (${res.status})`);
  return (data?.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
}

function json<T>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("AI reply was not JSON");
  return JSON.parse(text.slice(start, end + 1)) as T;
}

export type Reading = { pageNo: number | null; title: string; paras: string[]; uncertain: string[] };

const READ_SYSTEM = `You transcribe one photographed page of a handwritten Hindi notebook.
Rules:
- Copy the text exactly as written, in Devanagari. Keep the writer's own spelling; do not correct it.
- Split it into paragraphs the way the writer did.
- A page number is often written alone in a corner (usually top right). Return it as pageNo, else null. Do not include it in the text.
- A heading at the top goes in title (also not in paras).
- List in "uncertain" each word you could not read with confidence, spelled as you put it in the text.
- Leave out words that are crossed out.
Reply with JSON only: {"pageNo": number|null, "title": string, "paras": string[], "uncertain": string[]}`;

export async function readPage(jpeg: Buffer): Promise<Reading> {
  const text = await ask(
    [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: jpeg.toString("base64") } },
      { type: "text", text: "Transcribe this page." },
    ],
    READ_SYSTEM,
    8000,
  );
  const r = json<Partial<Reading>>(text);
  const paras = Array.isArray(r.paras) ? r.paras.map(String).map((s) => s.trim()).filter(Boolean) : [];
  return {
    pageNo: Number.isInteger(r.pageNo) ? (r.pageNo as number) : null,
    title: typeof r.title === "string" ? r.title.trim() : "",
    paras,
    uncertain: Array.isArray(r.uncertain) ? r.uncertain.map(String).filter((w) => paras.some((p) => p.includes(w))) : [],
  };
}

const INTENT_SYSTEM = `You turn one spoken instruction about a page of Hindi text into one edit action.
The speaker is the person who wrote the text. Carry out only what they asked; never suggest or add corrections of your own.
Paragraphs are numbered from 1 in the input; in your answer "para" counts from 0.
Reply with JSON only, one of:
{"type":"replace","target":"<exact words now in the text>","value":"<new words>","para":n}
{"type":"delete_word","target":"<exact words>","para":n}
{"type":"delete_sentence","which":"first"|"last","para":n}
{"type":"delete_para","para":n}
{"type":"insert_after","target":"<exact words>","value":"<new words>","para":n}
{"type":"note_start","para":n}
{"type":"read_aloud","para":n}
{"type":"next_page"} {"type":"prev_page"} {"type":"undo"} {"type":"done"}
{"type":"unknown"} if it is not an instruction about the page.
"target" must be copied exactly from the paragraph text. Omit "para" if you cannot tell.`;

export async function understand(spoken: string, paras: string[], focus: number | null): Promise<Action | null> {
  const listing = paras.map((p, i) => `${i + 1}. ${p}`).join("\n");
  const where = focus === null ? "" : `\nThe paragraph in focus is ${focus + 1}.`;
  const text = await ask([{ type: "text", text: `Page:\n${listing}${where}\n\nSpoken: ${spoken}` }], INTENT_SYSTEM, 400);
  const a = json<Action | { type: "unknown" }>(text);
  return a.type === "unknown" ? null : (a as Action);
}
