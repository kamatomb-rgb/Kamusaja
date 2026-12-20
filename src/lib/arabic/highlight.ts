import { normalizeText } from "./normalize.ts";

export type Segment = { text: string; match: boolean };

const TASHKEEL_OR_TATWEEL = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
const FOLD: Record<string, string> = {
  "\u0623": "\u0627", "\u0625": "\u0627", "\u0622": "\u0627", "\u0671": "\u0627",
  "\u0649": "\u064A", "\u0629": "\u0647", "\u0624": "\u0648", "\u0626": "\u064A",
};

/**
 * Normalisasi per karakter yang menjaga pemetaan ke teks asli.
 * Hasil `norm` identik dengan normalizeText(teks) untuk teks Arab biasa (diuji di tests/highlight.test.ts).
 */
export function normalizeWithMap(text: string): { norm: string; map: number[] } {
  let norm = "";
  const map: number[] = []; // map[i] = indeks karakter asli untuk norm[i]
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (TASHKEEL_OR_TATWEEL.test(c)) continue;
    let n = FOLD[c] ?? c;
    if (/[\u0660-\u0669\u06F0-\u06F9]/.test(n)) n = String(n.charCodeAt(0) & 0xf);
    if (!/[\u0621-\u064A0-9a-zA-Z]/.test(n)) n = " ";
    if (n === " " && (norm === "" || norm.endsWith(" "))) continue;
    norm += n;
    map.push(i);
  }
  return { norm, map };
}

/** Pecah teks asli menjadi segmen; bagian yang cocok dengan query (tanpa harakat/tanda baca) ditandai. */
export function highlightSegments(text: string, query: string): Segment[] {
  const q = normalizeText(query);
  if (!q) return [{ text, match: false }];
  const { norm, map } = normalizeWithMap(text);
  const ranges: [number, number][] = [];
  const terms = norm.includes(q) ? [q] : q.split(" ").filter((t) => t.length > 1);
  for (const term of terms) {
    let from = 0;
    for (;;) {
      const at = norm.indexOf(term, from);
      if (at < 0) break;
      const start = map[at];
      let end = map[at + term.length - 1] + 1;
      while (end < text.length && TASHKEEL_OR_TATWEEL.test(text[end])) end++; // sertakan harakat huruf terakhir
      ranges.push([start, end]);
      from = at + term.length;
    }
  }
  if (ranges.length === 0) return [{ text, match: false }];
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push([...r]);
  }
  const out: Segment[] = [];
  let pos = 0;
  for (const [s, e] of merged) {
    if (s > pos) out.push({ text: text.slice(pos, s), match: false });
    out.push({ text: text.slice(s, e), match: true });
    pos = e;
  }
  if (pos < text.length) out.push({ text: text.slice(pos), match: false });
  return out;
}

/** Potong teks panjang menjadi cuplikan di sekitar kecocokan pertama. */
export function snippet(text: string, query: string, radius = 140): Segment[] {
  const segs = highlightSegments(text, query);
  const firstIdx = segs.findIndex((s) => s.match);
  if (firstIdx < 0 || text.length <= radius * 2) return segs;
  let before = segs.slice(0, firstIdx).map((s) => s.text).join("");
  const hit = segs[firstIdx];
  let after = segs.slice(firstIdx + 1).map((s) => s.text).join("");
  const cutB = before.length > radius;
  const cutA = after.length > radius;
  if (cutB) before = "…" + before.slice(before.length - radius).replace(/^\S*\s/, "");
  if (cutA) after = after.slice(0, radius).replace(/\s\S*$/, "") + "…";
  return [{ text: before, match: false }, hit, { text: after, match: false }];
}
