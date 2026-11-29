import { clean, toNumber } from "./hindi";
import type { Action } from "./types";

/**
 * Built-in reader for spoken commands in Hindi, English or a mix of both.
 * It needs no AI key. Anything it does not recognise returns null, and the app
 * can then ask the AI model (if a key is set) or ask the writer to say it again.
 */

const PARA_WORD = "(?:पैराग्राफ|पेराग्राफ|पैरा|अनुच्छेद|paragraph|para)";
const VERB_WRITE = "(?:लिखो|लिख दो|लिखिए|लिखें|कर दो|करो|कीजिए|करें|बना दो|बनाओ)";
const VERB_DELETE = "(?:हटाओ|हटा दो|हटाइए|हटाएं|मिटाओ|मिटा दो|काटो|काट दो|delete|remove)";

/** Pulls a paragraph reference like "छठे पैराग्राफ का" or "paragraph 6" out of a sentence. */
function takePara(s: string): { rest: string; para?: number } {
  const before = new RegExp(`(\\S+)\\s+${PARA_WORD}\\s*(?:का|की|के|में|मे|से|of)?`, "i");
  const after = new RegExp(`${PARA_WORD}\\s+(?:number\\s+|नंबर\\s+)?(\\S+)\\s*(?:का|की|के|में|मे|से)?`, "i");
  for (const re of [after, before]) {
    const m = s.match(re);
    if (m) {
      const n = toNumber(m[1]);
      if (n) return { rest: (s.slice(0, m.index) + " " + s.slice((m.index ?? 0) + m[0].length)).trim(), para: n - 1 };
    }
  }
  return { rest: s };
}

const is = (s: string, re: RegExp) => re.test(s);

export function parseCommand(spoken: string): Action | null {
  const s = clean(spoken).toLowerCase();
  if (!s) return null;

  // Short replies first: they are whole utterances.
  if (is(s, /^(हाँ|हां|हा|जी|जी हाँ|जी हां|हाँ जी|हां जी|yes|ok|okay|ठीक है)$/)) return { type: "yes" };
  if (is(s, /^(नहीं|नही|ना|no|cancel|रहने दो|मत करो)$/)) return { type: "no" };
  if (is(s, /^(बस|बस इतना|बस इतना ही|हो गया अर्थ|that'?s all|end note)$/)) return { type: "note_end" };
  if (is(s, /^(रुको|बंद करो|stop|माइक बंद करो)$/)) return { type: "stop" };
  const alone = toNumber(s.replace(/^(नंबर|number)\s+/, ""));
  if (alone !== null && s.split(" ").length <= 2) return { type: "choose", index: alone - 1 };

  if (is(s, /(वापस करो|वापस कर दो|पहले जैसा करो|पहले जैसा कर दो|^वापस$|undo|अनडू)/)) return { type: "undo" };
  if (is(s, /(अगला पन्ना|अगले पन्ने|अगला पेज|next page)/)) return { type: "next_page" };
  if (is(s, /(पिछला पन्ना|पिछले पन्ने|पिछला पेज|previous page|last page)/)) return { type: "prev_page" };
  if (is(s, /(पूरा हुआ|पूरा हो गया|पन्ना पूरा|page done|^done$|finished)/)) return { type: "done" };

  const { rest, para } = takePara(s);

  if (is(rest, /(पढ़कर सुनाओ|पढ़ कर सुनाओ|पढ़के सुनाओ|सुनाओ|पढ़ो|read( it)?( aloud)?|read out)/)) return { type: "read_aloud", para };
  if (is(rest, /(अर्थ जोड़ो|अर्थ लिखो|मतलब जोड़ो|मतलब लिखो|भावार्थ|add (the )?meaning|add (a )?note|explanation)/)) {
    return { type: "note_start", para };
  }

  // "X की जगह Y लिखो" / "X के बजाय Y" / "replace X with Y" / "change X to Y".
  let m = rest.match(new RegExp(`^(.+?)\\s+(?:की जगह|के बजाय|के बजाए|की बजाय|के स्थान पर)\\s+(.+?)(?:\\s+${VERB_WRITE})?$`));
  if (m) return { type: "replace", target: m[1].trim(), value: m[2].trim(), para };
  m = rest.match(/^(?:replace|change)\s+(.+?)\s+(?:with|to|into)\s+(.+)$/);
  if (m) return { type: "replace", target: m[1].trim(), value: m[2].trim(), para };
  // "X को Y करो" — but not "X को हटाओ".
  m = rest.match(new RegExp(`^(.+?)\\s+को\\s+(.+?)\\s+${VERB_WRITE}$`));
  if (m && !new RegExp(VERB_DELETE).test(m[2])) return { type: "replace", target: m[1].trim(), value: m[2].trim(), para };

  // "X के बाद Y जोड़ो" / "after X add Y".
  m = rest.match(/^(.+?)\s+के बाद\s+(.+?)\s+(?:जोड़ो|जोड़ दो|लिखो|लिख दो)$/);
  if (m) return { type: "insert_after", target: m[1].trim(), value: m[2].trim(), para };
  m = rest.match(/^after\s+(.+?)\s+(?:add|write|insert)\s+(.+)$/);
  if (m) return { type: "insert_after", target: m[1].trim(), value: m[2].trim(), para };

  // Deletions.
  const del = new RegExp(`${VERB_DELETE}$`);
  if (del.test(rest) || /^(delete|remove)\s/.test(rest)) {
    const body = rest.replace(del, "").replace(/^(delete|remove)\s+/, "").replace(/\s+(को|the)$/, "").trim();
    if (/(आखिरी|अंतिम|last)\s*(वाक्य|लाइन|line|sentence)/.test(body)) return { type: "delete_sentence", which: "last", para };
    if (/(पहला|पहली|पहले|first)\s*(वाक्य|लाइन|line|sentence)/.test(body)) return { type: "delete_sentence", which: "first", para };
    if (!body || /^(यह|ये|इसे|पूरा|this|it|whole|पूरा पैराग्राफ)$/.test(body)) return { type: "delete_para", para };
    return { type: "delete_word", target: body.replace(/^(शब्द|word)\s+/, ""), para };
  }

  // Just naming a paragraph moves focus there: "पैराग्राफ चार".
  if (para !== undefined && !rest) return { type: "focus", para };

  return null;
}

/** What the app says back to confirm it understood, in Hindi. */
export function describe(a: Action): string {
  switch (a.type) {
    case "replace":
      return `${a.target} को ${a.value} कर दिया`;
    case "delete_word":
      return `${a.target} हटा दिया`;
    case "delete_sentence":
      return a.which === "last" ? "आखिरी वाक्य हटा दिया" : "पहला वाक्य हटा दिया";
    case "delete_para":
      return "पैराग्राफ हटा दिया";
    case "insert_after":
      return `${a.target} के बाद ${a.value} जोड़ दिया`;
    case "undo":
      return "पहले जैसा कर दिया";
    default:
      return "हो गया";
  }
}
