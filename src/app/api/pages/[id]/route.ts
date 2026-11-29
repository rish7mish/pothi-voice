import { NextResponse } from "next/server";
import { deletePage, getPage, updatePage } from "@/lib/store";
import type { Page } from "@/lib/types";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const page = await getPage((await params).id);
  return page ? NextResponse.json(page) : NextResponse.json({ error: "not found" }, { status: 404 });
}

/** Saves the editable parts of a page after each voice edit. */
export async function PATCH(req: Request, { params }: Ctx) {
  const body = (await req.json().catch(() => null)) as Partial<Page> | null;
  if (!body) return NextResponse.json({ error: "bad body" }, { status: 400 });
  const patch: Partial<Page> = {};
  if (Array.isArray(body.paras) && body.paras.every((p) => typeof p === "string")) patch.paras = body.paras;
  if (body.notes && typeof body.notes === "object") patch.notes = body.notes;
  if (Array.isArray(body.uncertain)) patch.uncertain = body.uncertain.map(String);
  if (body.status === "done" || body.status === "ready") patch.status = body.status;
  if (body.pageNo === null || Number.isInteger(body.pageNo)) patch.pageNo = body.pageNo ?? null;
  if (typeof body.title === "string") patch.title = body.title.slice(0, 120);
  const page = await updatePage((await params).id, patch);
  return page ? NextResponse.json(page) : NextResponse.json({ error: "not found" }, { status: 404 });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const ok = await deletePage((await params).id);
  return ok ? NextResponse.json({ ok }) : NextResponse.json({ error: "not found" }, { status: 404 });
}
