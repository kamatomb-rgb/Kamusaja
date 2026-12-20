import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { searchParams } from "@/lib/validators";
import { runSearch } from "@/lib/search";

export async function GET(request: Request) {
  const rl = rateLimit(`${clientKey(request.headers)}:search`, 30);
  if (!rl.ok) return NextResponse.json({ error: "Terlalu banyak permintaan" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  const url = new URL(request.url);
  const parsed = searchParams.safeParse({ q: url.searchParams.get("q") ?? "", page: url.searchParams.get("page") ?? undefined });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid" }, { status: 400 });
  try {
    return NextResponse.json(await runSearch(parsed.data.q, parsed.data.page));
  } catch {
    return NextResponse.json({ error: "Terjadi kesalahan pada server" }, { status: 500 });
  }
}
