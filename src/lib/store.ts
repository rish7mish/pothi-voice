import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import samples from "./samples.json";
import type { Page } from "./types";

/**
 * Pages live in one JSON file and photos in a folder, under DATA_DIR.
 * No database and no keys: Docker Compose mounts a volume there.
 * On first start the two bundled sample pages are copied in, so the app always has something to show.
 */

const DIR = path.resolve(process.env.DATA_DIR || "./data");
const FILE = path.join(DIR, "pages.json");
export const PHOTO_DIR = path.join(DIR, "photos");

// One write at a time; the app is used by one family, so a simple queue is enough.
let queue: Promise<unknown> = Promise.resolve();
// The first read (and the sample seed on a fresh folder) runs once, however many requests arrive together.
let loading: Promise<Page[]> | null = null;

function load(): Promise<Page[]> {
  loading ??= (async () => {
    try {
      return JSON.parse(await fs.readFile(FILE, "utf8")) as Page[];
    } catch {
      const pages = (samples as Page[]).map((p) => ({ ...p, createdAt: 0 }));
      await save(pages);
      return pages;
    }
  })().catch((err) => {
    loading = null; // let the next request try again
    throw err;
  });
  return loading;
}

async function save(pages: Page[]) {
  await fs.mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.${randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(pages, null, 1));
  await fs.rename(tmp, FILE);
}

function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

/** Notebook order, then the written page number, then the order pages were added. */
function order(a: Page, b: Page) {
  return (
    a.notebook.localeCompare(b.notebook) ||
    (a.pageNo ?? 1e9) - (b.pageNo ?? 1e9) ||
    (a.createdAt ?? 0) - (b.createdAt ?? 0)
  );
}

export async function listPages(): Promise<Page[]> {
  return [...(await load())].sort(order);
}

export async function getPage(id: string): Promise<Page | null> {
  return (await load()).find((p) => p.id === id) ?? null;
}

export async function createPage(fields: Partial<Page> & { notebook: string }): Promise<Page> {
  return locked(async () => {
    const pages = await load();
    const page: Page = {
      id: randomUUID(),
      notebook: fields.notebook,
      pageNo: fields.pageNo ?? null,
      title: fields.title ?? "",
      image: fields.image ?? null,
      paras: fields.paras ?? [],
      notes: fields.notes ?? {},
      uncertain: fields.uncertain ?? [],
      status: fields.status ?? "waiting",
      createdAt: Date.now(),
    };
    pages.push(page);
    await save(pages);
    return page;
  });
}

export async function updatePage(id: string, patch: Partial<Page>): Promise<Page | null> {
  return locked(async () => {
    const pages = await load();
    const i = pages.findIndex((p) => p.id === id);
    if (i < 0) return null;
    pages[i] = { ...pages[i], ...patch, id };
    await save(pages);
    return pages[i];
  });
}

export async function deletePage(id: string): Promise<boolean> {
  return locked(async () => {
    const pages = await load();
    const i = pages.findIndex((p) => p.id === id);
    if (i < 0) return false;
    const [gone] = pages.splice(i, 1);
    await save(pages);
    if (gone.image?.startsWith("/api/photo/")) {
      await fs.rm(path.join(PHOTO_DIR, path.basename(gone.image)), { force: true });
    }
    return true;
  });
}

/** Saves a photo and returns its served path. */
export async function savePhoto(bytes: Buffer): Promise<string> {
  await fs.mkdir(PHOTO_DIR, { recursive: true });
  const name = `${randomUUID()}.jpg`;
  await fs.writeFile(path.join(PHOTO_DIR, name), bytes);
  return `/api/photo/${name}`;
}

export async function readPhoto(name: string): Promise<Buffer | null> {
  if (!/^[0-9a-f-]{36}\.jpg$/.test(name)) return null;
  try {
    return await fs.readFile(path.join(PHOTO_DIR, name));
  } catch {
    return null;
  }
}
