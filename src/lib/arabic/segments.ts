import { highlightSegments } from "./highlight.ts";

export type QuoteRange = { start: number; end: number; refs: string[] };
export type Piece = { text: string; match: boolean };
export type Group = { quote: QuoteRange | null; pieces: Piece[] };

/**
 * Menggabungkan dua lapisan penanda pada satu teks: sorotan pencarian dan kutipan ayat.
 * Teks dipotong di semua batas, lalu potongan berurutan dengan kutipan yang sama dikelompokkan.
 */
export function buildGroups(text: string, query: string | undefined, quotes: QuoteRange[] = []): Group[] {
  const marks: [number, number][] = [];
  if (query) {
    let pos = 0;
    for (const s of highlightSegments(text, query)) {
      if (s.match) marks.push([pos, pos + s.text.length]);
      pos += s.text.length;
    }
  }
  const clean: QuoteRange[] = [];
  for (const q of [...quotes].filter((x) => x.start < x.end && x.end <= text.length).sort((a, b) => a.start - b.start))
    if (!clean.length || q.start >= clean[clean.length - 1].end) clean.push(q);

  const cuts = new Set<number>([0, text.length]);
  for (const [a, b] of marks) { cuts.add(a); cuts.add(b); }
  for (const q of clean) { cuts.add(q.start); cuts.add(q.end); }
  const pts = [...cuts].sort((a, b) => a - b);

  const groups: Group[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const quote = clean.find((q) => a >= q.start && b <= q.end) ?? null;
    const piece: Piece = { text: text.slice(a, b), match: marks.some(([x, y]) => a >= x && b <= y) };
    const last = groups[groups.length - 1];
    if (last && last.quote === quote) last.pieces.push(piece);
    else groups.push({ quote, pieces: [piece] });
  }
  return groups;
}
