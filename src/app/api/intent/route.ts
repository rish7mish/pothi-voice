import { NextResponse } from "next/server";
import { KeyNotSet, understand } from "@/lib/ai";

export const dynamic = "force-dynamic";

/** Free-form spoken instructions the built-in reader did not recognise go to the AI model. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { spoken?: string; paras?: string[]; focus?: number | null } | null;
  const spoken = String(body?.spoken ?? "").trim().slice(0, 500);
  const paras = Array.isArray(body?.paras) ? body!.paras.map(String).slice(0, 60) : [];
  if (!spoken) return NextResponse.json({ error: "empty" }, { status: 400 });
  try {
    const action = await understand(spoken, paras, typeof body?.focus === "number" ? body.focus : null);
    return NextResponse.json({ action });
  } catch (e) {
    if (e instanceof KeyNotSet) return NextResponse.json({ error: "key not set" }, { status: 503 });
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
