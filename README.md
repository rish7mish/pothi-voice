# पोथी · Pothi Voice

**Handwritten Hindi notebooks, checked and explained by the writer's own voice.**

Built for the Scaler × Wispr Flow *Build Out Loud* hackathon, Round 2 (theme: **Everyday access for all**).

## The problem
Across India, elders have decades of knowledge in handwritten notebooks — katha notes, recipes, home remedies, diaries — mostly in Hindi and other Indian languages. A typist misreads handwriting they don't know; a scanning app gets Hindi handwriting wrong. Only the writer knows what each word was meant to be, and what it means. But most elders cannot comfortably type Devanagari, so they can't fix the text themselves.

## The voice-first flow
1. **Photograph a page.** An AI model reads the handwriting exactly as written and marks words it is unsure of (yellow).
2. **Correct it by speaking.** Tap the mic once; after every reply it listens again by itself, so a whole page can be done by voice:
   - `करोणो की जगह करोड़ों लिखो` — write करोड़ों instead of करोणो
   - `छठे पैराग्राफ का आखिरी वाक्य हटाओ` — delete the last sentence of paragraph six
   - `पैराग्राफ चार` · `इसका अर्थ जोड़ो` … `बस` — record a spoken explanation under a paragraph
   - `पढ़कर सुनाओ` (read it to me) · `वापस करो` (undo) · `अगला पन्ना` (next page) · `पूरा हुआ` (done)
   - English and mixed sentences work too: `replace X with Y`, `next page`.
3. **Every edit applies at once**, glows green, and is spoken back ("करोणो को करोड़ों कर दिया"). If it was misheard, `वापस करो` undoes it. Only big deletions ask first (`हटा दूँ?` → `हाँ`).
4. **Misheard word?** The app highlights the closest words, numbered, and asks `इनमें से कौन सा?` — answer by number.
5. **Book.** Finished pages, with each spoken explanation boxed under its paragraph, print to an A5 PDF.

The app never suggests corrections of its own: text changes only from the photo reading and from the writer's spoken instructions.

## Run it
```bash
docker compose up --build
```
Open http://localhost:3000. No keys and no `.env` are needed: the app starts with two sample notebook pages, and the whole voice-correction flow, notes and book work.

Voice input uses the browser's built-in speech recognition — use **Chrome** (desktop or Android) and allow the microphone. Localhost counts as a secure origin.

### Try it in 2 minutes
1. Open http://localhost:3000 in Chrome. Tap **English** (top right) if you'd like the screens in English.
2. Click step **2. बोलकर जाँचें / Check by voice**. A real notebook page opens: photo on the left, text on the right.
3. Tap the green **▶ काम शुरू करें / Start work** button and allow the microphone. The app says how many words it is unsure of, then listens.
4. Say these, one at a time, and wait for each reply:

| Say | Read it as | What happens |
|---|---|---|
| पैराग्राफ एक | *paragraph ek* | Paragraph 1 is selected (its number fills in) |
| मनु की जगह मनू लिखो | *manu ki jagah manoo likho* | मनु becomes मनू, glows green and is said back |
| वापस करो | *vaapas karo* | Undo |
| दूसरा पैराग्राफ हटाओ, then नहीं | *doosra paragraph hatao*, then *nahin* | Paragraph 2 turns red and waits for a yes; "no" keeps it |
| इसका अर्थ जोड़ो … (any sentence) … बस | *iska arth jodo* … *bas* | The sentence is saved as a note under the paragraph |
| पूरा हुआ | *poora hua* | Page done; the next page opens |

5. Open **किताब / Book** from the home page: the finished page is there with its note, ready to print as a PDF.

Tap **?** on the review screen for the full list of commands. The demo video shows the same flow.

### Languages
- **Screens:** Hindi by default (for elders), or English with the switch at the top right. The choice is remembered.
- **Voice:** the app always listens in Hindi (`hi-IN`) and speaks its replies in Hindi. Hindi, English and mixed sentences are understood; these work in English too: *undo*, *next page*, *previous page*, *done*, *read aloud*.
- **Text:** pages are Devanagari, kept exactly as written. Other Indian languages are future work.

### Optional key
Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY` to enable:
- reading **new** photographed pages (without a key the photo is saved and the page shows "key not set"), and
- understanding **free-form** spoken instructions the built-in command reader doesn't know.

Docker Compose also picks up `ANTHROPIC_API_KEY` from your shell, so if it is already exported the keyed features turn on without a `.env`. To try the no-key path, run `env -u ANTHROPIC_API_KEY docker compose up --build`. Open http://localhost:3000/api/status to see which mode is on (`{"aiKey": true}` or `false`).

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | — | Optional. Photo reading and free-form commands. |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Model for both. |
| `DATA_DIR` | `./data` (`/data` in Docker) | Pages (`pages.json`) and photos. |

## How it works
- **Next.js** app; one container; data in a JSON file plus a photo folder on a Docker volume. No database.
- `src/lib/commands.ts` — built-in reader for spoken Hindi/English commands (no AI, no key): number words, ordinals (`छठे`), paragraph references, replace / delete / insert / note / navigate / undo / yes-no / numbered choice.
- `src/lib/edit.ts` — applies an edit to a page; loose matching for speech spelling drift (nukta, anusvara, ण/न); closest-word suggestions; confirmation for big deletions; notes stay with their paragraphs.
- `src/lib/useVoice.ts` — Web Speech API listen → reply → listen loop, 8-second silence timeout, spoken replies in Hindi.
- `src/lib/ai.ts` — photo reading and free-form command understanding with Claude (only when a key is set).
- Tests: `npm test` (parser and edit logic).

## What was built when
This repository was written from scratch during Round 2 (29–30 Nov 2026). An earlier prototype of the same idea (photo reading plus tap-to-correct) existed before the hackathon in a separate repository; no code from it is used here. The two sample pages are real pages from my mother's notebooks, whose text and photos that prototype produced.
