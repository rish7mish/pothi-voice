import { readPhoto } from "@/lib/store";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const bytes = await readPhoto((await params).name);
  if (!bytes) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=31536000, immutable" },
  });
}
