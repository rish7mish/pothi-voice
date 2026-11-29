/** Small helpers for spoken Hindi: number words, light normalisation and fuzzy word matching. */

const CARDINALS: Record<string, number> = {
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, छे: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15, सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19, बीस: 20,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

const ORDINALS: Record<string, number> = {
  पहला: 1, पहले: 1, पहली: 1, दूसरा: 2, दूसरे: 2, दूसरी: 2, तीसरा: 3, तीसरे: 3, तीसरी: 3,
  चौथा: 4, चौथे: 4, चौथी: 4, पांचवां: 5, पांचवें: 5, पाँचवें: 5, पांचवे: 5, छठा: 6, छठे: 6, छठी: 6,
  सातवां: 7, सातवें: 7, आठवां: 8, आठवें: 8, नौवां: 9, नौवें: 9, दसवां: 10, दसवें: 10,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
};

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

/** "छठे", "6", "६", "six" → 6. Returns null if the word is not a number. */
export function toNumber(word: string): number | null {
  const w = word.trim().toLowerCase();
  if (!w) return null;
  const ascii = [...w].map((c) => (DEVANAGARI_DIGITS.includes(c) ? String(DEVANAGARI_DIGITS.indexOf(c)) : c)).join("");
  if (/^\d+$/.test(ascii)) return Number(ascii);
  return CARDINALS[w] ?? ORDINALS[w] ?? null;
}

/** Trim, drop sentence punctuation and quotes, collapse spaces. Keeps Devanagari as spoken. */
export function clean(s: string): string {
  return s
    .replace(/[“”"'‘’`]/g, "")
    .replace(/[।॥.?!,;:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A looser key for comparing words: drops nukta and nasal marks that speech engines add or drop at random. */
export function looseKey(word: string): string {
  return clean(word)
    .normalize("NFC")
    .replace(/[़ँं]/g, "") // nukta, chandrabindu, anusvara
    .replace(/ण/g, "न")
    .toLowerCase();
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Splits text into words, keeping only the letters of each (no punctuation). */
export function words(text: string): string[] {
  return text.split(/\s+/).map((w) => w.replace(/[।॥.?!,;:“”"'()]/g, "")).filter(Boolean);
}

/** The words in `text` that look most like `target`, best first (at most `limit`, no duplicates). */
export function closestWords(text: string, target: string, limit = 3): string[] {
  const t = looseKey(target);
  const scored = new Map<string, number>();
  for (const w of words(text)) {
    if (scored.has(w)) continue;
    const d = levenshtein(looseKey(w), t) / Math.max(t.length, 1);
    scored.set(w, d);
  }
  return [...scored.entries()]
    .filter(([, d]) => d <= 0.6)
    .sort((a, b) => a[1] - b[1])
    .slice(0, limit)
    .map(([w]) => w);
}
