import { normalizeWithMap } from "./highlight.ts";

/**
 * Mendeteksi kutipan ayat Al-Qur'an di teks Lisan.
 * Rasm Utsmani menghilangkan banyak alif ("الصرط") sedangkan Lisan menulis lengkap ("الصراط"),
 * jadi pencocokan memakai "kerangka": teks ternormalisasi tanpa alif dan hamzah.
 * Metode: indeks n-gram kata dari seluruh ayat, lalu setiap n-gram di teks diperluas ke kiri/kanan.
 */

export type Verse = { ref: string; text: string };
export type Quote = { start: number; end: number; refs: string[]; words: number };
export type QuranIndex = { verses: string[][]; refs: string[]; grams: Map<string, number[]>; n: number };

// huruf yang dibuang dari kerangka tetapi tetap bagian dari kata di teks asli
const DROPPED = /[\u0627\u0621\u0623\u0625\u0622\u0671\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;

/** Kerangka teks: tanpa harakat, tanda baca, alif, hamzah. map[i] = indeks karakter asli. */
export function skeleton(text: string): { s: string; map: number[] } {
  const { norm, map } = normalizeWithMap(text);
  let s = "";
  const m: number[] = [];
  for (let i = 0; i < norm.length; i++) {
    const c = norm[i];
    if (c === "\u0627" || c === "\u0621") continue;
    if (c === " " && (s === "" || s.endsWith(" "))) continue;
    s += c;
    m.push(map[i]);
  }
  return { s: s.trimEnd(), map: m };
}

const words = (s: string) => s.split(" ").filter(Boolean);

export function buildIndex(verses: Verse[], n = 4): QuranIndex {
  const vw: string[][] = [];
  const refs: string[] = [];
  const grams = new Map<string, number[]>();
  verses.forEach((v, idx) => {
    const w = words(skeleton(v.text).s);
    vw.push(w);
    refs.push(v.ref);
    for (let i = 0; i + n <= w.length; i++) {
      const key = w.slice(i, i + n).join(" ");
      const arr = grams.get(key);
      if (!arr) grams.set(key, [idx]);
      else if (arr[arr.length - 1] !== idx) arr.push(idx);
    }
  });
  return { verses: vw, refs, grams, n };
}

export function findQuotes(text: string, index: QuranIndex, maxRefs = 3): Quote[] {
  const { s, map } = skeleton(text);
  if (!s) return [];
  // posisi awal dan akhir tiap kata dalam kerangka
  const ws: { w: string; a: number; b: number }[] = [];
  const re = /\S+/g;
  for (let m = re.exec(s); m; m = re.exec(s)) ws.push({ w: m[0], a: m.index, b: m.index + m[0].length - 1 });
  const n = index.n;
  const runs: { from: number; to: number; verse: number }[] = [];

  for (let i = 0; i + n <= ws.length; i++) {
    const hits = index.grams.get(ws.slice(i, i + n).map((x) => x.w).join(" "));
    if (!hits) continue;
    for (const v of hits) {
      const vw = index.verses[v];
      // cari posisi n-gram yang sama di ayat, lalu perluas
      for (let j = 0; j + n <= vw.length; j++) {
        let ok = true;
        for (let k = 0; k < n; k++) if (vw[j + k] !== ws[i + k].w) { ok = false; break; }
        if (!ok) continue;
        let l = 0;
        while (i - l - 1 >= 0 && j - l - 1 >= 0 && ws[i - l - 1].w === vw[j - l - 1]) l++;
        let r = n;
        while (i + r < ws.length && j + r < vw.length && ws[i + r].w === vw[j + r]) r++;
        runs.push({ from: i - l, to: i + r - 1, verse: v });
      }
    }
  }
  if (runs.length === 0) return [];

  // gabungkan run yang tumpang tindih; pertahankan ayat dengan kecocokan terpanjang
  runs.sort((a, b) => a.from - b.from || b.to - a.to);
  const groups: { from: number; to: number; best: Map<number, number> }[] = [];
  for (const r of runs) {
    const g = groups[groups.length - 1];
    if (g && r.from <= g.to + 0) {
      g.to = Math.max(g.to, r.to);
      g.best.set(r.verse, Math.max(g.best.get(r.verse) ?? 0, r.to - r.from + 1));
    } else groups.push({ from: r.from, to: r.to, best: new Map([[r.verse, r.to - r.from + 1]]) });
  }

  return groups.map((g) => {
    const top = Math.max(...g.best.values());
    const refs = [...g.best.entries()].filter(([, len]) => len === top).map(([v]) => index.refs[v]).sort(naturalRef).slice(0, maxRefs);
    let start = map[ws[g.from].a];
    while (start > 0 && DROPPED.test(text[start - 1])) start--; // alif/hamzah di awal kata
    let end = map[ws[g.to].b] + 1;
    while (end < text.length && DROPPED.test(text[end])) end++; // alif/harakat di akhir kata
    return { start, end, refs, words: g.to - g.from + 1 };
  });
}

function naturalRef(a: string, b: string) {
  const [as, aa] = a.split(":").map(Number);
  const [bs, ba] = b.split(":").map(Number);
  return as - bs || aa - ba;
}
