/**
 * Pembatas laju sederhana (jendela geser, di memori). Cukup untuk satu proses/pemakaian pribadi.
 * Untuk beberapa instance server, ganti dengan penyimpanan bersama (mis. Redis).
 * Catatan: header x-forwarded-for hanya bisa dipercaya bila aplikasi berada di belakang proxy tepercaya.
 */
const hits = new Map<string, number[]>();
let lastSweep = 0;

export function rateLimit(key: string, limit = 60, windowMs = 60_000, now = Date.now()) {
  if (now - lastSweep > windowMs) {
    lastSweep = now;
    for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return { ok: false as const, retryAfter: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)) };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true as const, retryAfter: 0 };
}

export function clientKey(h: { get(name: string): string | null }): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 64) || h.get("x-real-ip") || "local";
}
