import { NextResponse } from "next/server";
import { hasKey } from "@/lib/ai";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ aiKey: hasKey() });
}
