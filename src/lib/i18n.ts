/**
 * Screen text in Hindi (the default, for elders) and English (for family members and judges).
 * Only the screen changes: the app still listens in Hindi and speaks its replies in Hindi.
 */

export type Lang = "hi" | "en";
export const LANG_COOKIE = "pothi-lang";
export const parseLang = (v: string | undefined | null): Lang => (v === "en" ? "en" : "hi");

type Status = "waiting" | "ready" | "done" | "error";

/** A voice command to show in help: what to say, how to read it aloud, and what it does. */
export type HelpItem = { say: string; roman: string; does: string };

const hi = {
  switchTo: "English",
  switchLabel: "Switch to English",
  guide: "Voice-first app for handwritten Hindi notebooks. Open step 2, tap the green button and speak. Use Chrome.",

  // Home
  lead: "हाथ से लिखी कॉपी, अपनी आवाज़ से जाँची हुई किताब तक।",
  step1: "1. पन्ने जोड़ें",
  step2: "2. बोलकर जाँचें",
  step3: "3. किताब",
  nPages: (n: number) => `${n} पन्ने`,
  leftDone: (left: number, done: number) => `${left} बाकी · ${done} पूरे`,
  nReady: (n: number) => `${n} पन्ने तैयार`,
  allPages: "सभी पन्ने",
  noKeyHome: "AI key not set — नई फोटो पढ़ना बंद है; जाँच और किताब चलती हैं",

  // Shared headers
  home: "← घर",
  pagesBack: "← पन्ने",
  pages: "पन्ने",
  add: "＋ जोड़ें",
  addPages: "पन्ने जोड़ें",
  book: "किताब",
  pageN: (n: number | string) => `पन्ना ${n}`,
  status: { waiting: "पढ़ना बाकी", ready: "जाँचना है", done: "पूरा", error: "पढ़ा नहीं गया" } as Record<Status, string>,
  noPages: "अभी कोई पन्ना नहीं है।",

  // Add
  notebookName: "कॉपी का नाम",
  tabPhoto: "📷 फोटो",
  tabSpeak: "🎙 बोलकर लिखें",
  takePhoto: "फोटो खींचें",
  noKeyAdd: "AI key not set: फोटो सेव होगी, पर पढ़ी तभी जाएगी जब key लगेगी।",
  dictateHint: "पन्ना बोलकर लिखिए। हर बार रुकने पर नया पैराग्राफ बनेगा।",
  savePage: "✓ पन्ना सेव करें",
  photoN: (n: number) => `फोटो ${n}`,
  spokenPage: "बोला हुआ पन्ना",
  savedNoKey: "सेव हुई। AI key not set, इसलिए अभी पढ़ी नहीं गई।",
  notRead: "पढ़ा नहीं गया",
  notSaved: "सेव नहीं हुई",
  stSending: "सेव हो रही है…",
  stReading: "पढ़ रहे हैं…",
  stReady: "तैयार",
  stFailed: "रुका",
  check: "जाँचें →",

  // Book
  print: "PDF / प्रिंट",
  bookEmpty: "अभी कोई पन्ना पूरा नहीं हुआ। जाँच के बाद “पूरा हुआ” बोलिए।",
  bookAll: "अधूरे पन्ने भी देखें",

  // A photographed page not read yet
  notReadYet: "पन्ना अभी पढ़ा नहीं गया",
  network: "नेटवर्क की गड़बड़ी",
  noKeyRead: "AI key not set — फोटो पढ़ने के लिए ANTHROPIC_API_KEY चाहिए।",
  readFailed: (m: string) => `पढ़ा नहीं गया: ${m}`,
  reading: "पढ़ रहे हैं…",
  readPage: "पन्ना पढ़ें",

  // Review
  done: "पूरा",
  prevPage: "पिछला पन्ना",
  nextPage: "अगला पन्ना",
  photoAlt: "कॉपी के पन्ने की फोटो",
  enlarge: "⤢ बड़ा देखें",
  enlargeLabel: "फोटो बड़ी करके देखें",
  close: "बंद करें",
  noText: "इस पन्ने पर अभी कोई लिखावट नहीं है।",
  meaning: "अर्थ:",
  yesDelete: "✓ हाँ, हटाओ",
  no: "✗ नहीं",
  start: "▶ काम शुरू करें",
  startHint: "फिर कहिए, जैसे:",
  helpTitle: "ऐसे बोलिए",
  helpEnglish: "ये अंग्रेज़ी में भी चलते हैं: undo, next page, previous page, done, read aloud",
  noKeyHelp: "AI key not set: ऊपर दिए वाक्य चलते हैं; खुली भाषा के आदेशों के लिए key चाहिए।",
  unsupported: "इस ब्राउज़र में आवाज़ नहीं चलती। Chrome खोलिए।",
  listeningNote: "अर्थ सुन रहे हैं… पूरा होने पर “बस” कहिए",
  listening: "सुन रहे हैं…",
  speaking: "बोल रहे हैं…",
  idle: "माइक दबाइए और बोलिए",
  heard: "सुना:",
  saveError: "सेव नहीं हुआ, नेटवर्क देखिए। बदलाव इसी स्क्रीन पर हैं।",
  micOn: "माइक चालू करें",
  micOff: "माइक बंद करें",
  whatToSay: "क्या बोल सकते हैं?",
  undo: "वापस करें",
  undoShort: " वापस",
  doneBtn: "✓ पूरा",
  showRoman: false,
};

const en: typeof hi = {
  switchTo: "हिंदी",
  switchLabel: "हिंदी में देखें",
  guide: "Open step 2, tap the green button and speak (Chrome). The app listens and replies in Hindi; tap “?” there to see what to say.",

  lead: "Handwritten notebooks, checked by the writer’s own voice, into a book.",
  step1: "1. Add pages",
  step2: "2. Check by voice",
  step3: "3. Book",
  nPages: (n) => `${n} ${n === 1 ? "page" : "pages"}`,
  leftDone: (left, done) => `${left} to check · ${done} done`,
  nReady: (n) => `${n} ${n === 1 ? "page" : "pages"} ready`,
  allPages: "All pages",
  noKeyHome: "AI key not set — reading new photos is off; checking and the book still work",

  home: "← Home",
  pagesBack: "← Pages",
  pages: "Pages",
  add: "＋ Add",
  addPages: "Add pages",
  book: "Book",
  pageN: (n) => `Page ${n}`,
  status: { waiting: "Not read yet", ready: "To check", done: "Done", error: "Couldn’t read" },
  noPages: "No pages yet.",

  notebookName: "Notebook name",
  tabPhoto: "📷 Photo",
  tabSpeak: "🎙 Dictate",
  takePhoto: "Take photo",
  noKeyAdd: "AI key not set: the photo is saved, and read once a key is added.",
  dictateHint: "Dictate the page in Hindi. Each pause starts a new paragraph.",
  savePage: "✓ Save page",
  photoN: (n) => `Photo ${n}`,
  spokenPage: "Dictated page",
  savedNoKey: "Saved. AI key not set, so it hasn’t been read yet.",
  notRead: "Couldn’t read",
  notSaved: "Couldn’t save",
  stSending: "Saving…",
  stReading: "Reading…",
  stReady: "Ready",
  stFailed: "Stopped",
  check: "Check →",

  print: "PDF / Print",
  bookEmpty: "No page is done yet. After checking a page, say “पूरा हुआ” (done).",
  bookAll: "Show unfinished pages too",

  notReadYet: "This page hasn’t been read yet",
  network: "Network problem",
  noKeyRead: "AI key not set — reading photos needs ANTHROPIC_API_KEY.",
  readFailed: (m) => `Couldn’t read: ${m}`,
  reading: "Reading…",
  readPage: "Read page",

  done: "Done",
  prevPage: "Previous page",
  nextPage: "Next page",
  photoAlt: "Photo of the notebook page",
  enlarge: "⤢ Enlarge",
  enlargeLabel: "Open the photo larger",
  close: "Close",
  noText: "No writing on this page yet.",
  meaning: "Meaning:",
  yesDelete: "✓ Yes, delete",
  no: "✗ No",
  start: "▶ Start work",
  startHint: "Then say, for example:",
  helpTitle: "Say it like this (in Hindi)",
  helpEnglish: "These also work in English: undo, next page, previous page, done, read aloud",
  noKeyHelp: "AI key not set: the commands above work; free-form commands need a key.",
  unsupported: "Voice doesn’t work in this browser. Open Chrome.",
  listeningNote: "Listening for the meaning… say “बस” (bas) to finish",
  listening: "Listening…",
  speaking: "Speaking…",
  idle: "Tap the mic and speak",
  heard: "Heard:",
  saveError: "Couldn’t save. Check the network; your changes are still on screen.",
  micOn: "Turn mic on",
  micOff: "Turn mic off",
  whatToSay: "What can I say?",
  undo: "Undo",
  undoShort: " Undo",
  doneBtn: "✓ Done",
  showRoman: true,
};

export const T = { hi, en };
export type Dict = typeof hi;

/** The commands shown in help, with how to read them aloud and what they do. They work on the sample pages. */
export const HELP: HelpItem[] = [
  { say: "पैराग्राफ एक", roman: "paragraph ek", does: "select paragraph 1" },
  { say: "मनु की जगह मनू लिखो", roman: "manu ki jagah manoo likho", does: "write मनू instead of मनु" },
  { say: "पहले पैराग्राफ का आखिरी वाक्य हटाओ", roman: "pehle paragraph ka aakhiri vaakya hatao", does: "delete the last sentence of paragraph 1" },
  { say: "इसका अर्थ जोड़ो … बस", roman: "iska arth jodo … bas", does: "record a meaning; say “bas” to save it" },
  { say: "पढ़कर सुनाओ · वापस करो · अगला पन्ना · पूरा हुआ", roman: "padhkar sunao · vaapas karo · agla panna · poora hua", does: "read aloud · undo · next page · done" },
];
