import { NextResponse } from "next/server";
import { KeyNotSet, readPage } from "@/lib/ai";
import { getPage, readPhoto, updatePage } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Reads the page's photo with the AI model and fills in its text. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const page = await getPage(id);
  if (!page?.image?.startsWith("/api/photo/")) return NextResponse.json({ error: "no photo to read" }, { status: 404 });
  const photo = await readPhoto(page.image.split("/").pop()!);
  if (!photo) return NextResponse.json({ error: "photo missing" }, { status: 404 });
  try {
    const r = await readPage(photo);
    const updated = await updatePage(id, {
      paras: r.paras,
      title: r.title,
      pageNo: r.pageNo ?? page.pageNo,
      uncertain: r.uncertain,
      status: "ready",
      error: undefined,
    });
    return NextResponse.json(updated);
  } catch (e) {
    const keyless = e instanceof KeyNotSet;
    const message = keyless ? "key not set" : (e as Error).message;
    await updatePage(id, { status: "error", error: message });
    return NextResponse.json({ error: message }, { status: keyless ? 503 : 502 });
  }
}
