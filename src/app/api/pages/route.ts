import { NextResponse } from "next/server";
import { createPage, listPages, savePhoto } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await listPages());
}

/**
 * Adds a page. Either a photo (multipart: file, notebook), which is read afterwards
 * by POST /api/pages/:id/read, or dictated text (JSON: notebook, text), one paragraph per line.
 */
export async function POST(req: Request) {
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    const notebook = String(form.get("notebook") ?? "").trim() || "मेरी कॉपी";
    if (!(file instanceof Blob) || file.size === 0) return NextResponse.json({ error: "no photo" }, { status: 400 });
    if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "photo too large" }, { status: 413 });
    const image = await savePhoto(Buffer.from(await file.arrayBuffer()));
    const page = await createPage({ notebook: notebook.slice(0, 40), image, status: "waiting" });
    return NextResponse.json(page);
  }
  const body = (await req.json().catch(() => null)) as { notebook?: string; text?: string; title?: string } | null;
  const text = String(body?.text ?? "").trim();
  if (!text) return NextResponse.json({ error: "empty" }, { status: 400 });
  if (text.length > 20000) return NextResponse.json({ error: "too long" }, { status: 413 });
  const paras = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const page = await createPage({
    notebook: String(body?.notebook ?? "").trim().slice(0, 40) || "बोले गए पन्ने",
    title: String(body?.title ?? "").trim().slice(0, 120),
    paras,
    status: "ready",
  });
  return NextResponse.json(page);
}
