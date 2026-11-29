/** One notebook page: its photo, its text split into paragraphs, and the writer's spoken notes. */
export type Page = {
  id: string;
  notebook: string;
  /** The number written on the page, if known. */
  pageNo: number | null;
  title: string;
  /** Served path of the photo, or null for a page dictated without a photo. */
  image: string | null;
  paras: string[];
  /** Explanation notes, keyed by paragraph index. */
  notes: Record<number, string>;
  /** Words the reader was unsure of; shown highlighted until the writer fixes or accepts them. */
  uncertain: string[];
  status: "waiting" | "ready" | "done" | "error";
  error?: string;
  /** Bundled sample pages, so the app works without any keys. */
  sample?: boolean;
  createdAt?: number;
};

/** What a spoken sentence asks the app to do. */
export type Action =
  | { type: "replace"; target: string; value: string; para?: number }
  | { type: "delete_word"; target: string; para?: number }
  | { type: "delete_sentence"; which: "first" | "last"; para?: number }
  | { type: "delete_para"; para?: number }
  | { type: "insert_after"; target: string; value: string; para?: number }
  | { type: "focus"; para: number }
  | { type: "note_start"; para?: number }
  | { type: "note_end" }
  | { type: "next_page" }
  | { type: "prev_page" }
  | { type: "read_aloud"; para?: number }
  | { type: "undo" }
  | { type: "done" }
  | { type: "yes" }
  | { type: "no" }
  | { type: "choose"; index: number }
  | { type: "stop" };

/** The part of a page that voice edits change; kept as snapshots for undo. */
export type PageText = { paras: string[]; notes: Record<number, string>; uncertain: string[] };
