import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { suggestParams } from "@/lib/validators";
import { normalizeRoot } from "@/lib/arabic/normalize.ts";
import { suggestRoots } from "@/db/queries";

export async function GET(request: Request) {
  const rl = rateLimit(`${clientKey(request.headers)}:suggest`, 120);
  if (!rl.ok) return NextResponse.json({ error: "Terlalu banyak permintaan" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  const parsed = suggestParams.safeParse({ q: new URL(request.url).searchParams.get("q") ?? "" });
  if (!parsed.success) return NextResponse.json({ items: [] });
  const prefix = normalizeRoot(parsed.data.q);
  if (prefix.length < 2) return NextResponse.json({ items: [] });
  try {
    const items = await suggestRoots(prefix);
    return NextResponse.json({ items }, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch {
    return NextResponse.json({ items: [] }, { status: 500 });
  }
}
