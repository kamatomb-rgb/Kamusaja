import { normalizeRoot } from "./normalize.ts";

/**
 * Menebak kandidat jadzr dari sebuah kata (heuristik, bukan analis morfologi penuh).
 * Hasilnya SELALU berupa daftar kandidat; pemanggil menyaringnya dengan tabel roots.
 * Urutan = peringkat: kata itu sendiri, lalu kandidat dengan sedikit pengupasan.
 */

const PREFIXES = ["وال", "فال", "بال", "كال", "لل", "ال", "و", "ف", "ب", "ك", "ل", "س", "است", "يست", "تست", "نست", "ست", "مت", "يت", "تت", "نت", "م", "ت", "ي", "ن", "ا"];
const SUFFIXES = ["هما", "كما", "تما", "ون", "ين", "ان", "ات", "اء", "ها", "هم", "هن", "كم", "كن", "نا", "تم", "تن", "وا", "ني", "ة", "ه", "ك", "ي", "ت", "ا", "ن", "ء"];
const WEAK = new Set(["ا", "و", "ي"]);

function stripPrefixes(w: string): string[] {
  const out = new Set<string>([w]);
  let frontier = [w];
  for (let depth = 0; depth < 3; depth++) {
    const next: string[] = [];
    for (const s of frontier)
      for (const p of PREFIXES)
        if (s.startsWith(p) && s.length - p.length >= 2) {
          const t = s.slice(p.length);
          if (!out.has(t)) { out.add(t); next.push(t); }
        }
    frontier = next;
  }
  return [...out];
}

function stripSuffixes(w: string): string[] {
  const out = new Set<string>([w]);
  let frontier = [w];
  for (let depth = 0; depth < 2; depth++) {
    const next: string[] = [];
    for (const s of frontier)
      for (const x of SUFFIXES)
        if (s.endsWith(x) && s.length - x.length >= 2) {
          const t = s.slice(0, -x.length);
          if (!out.has(t)) { out.add(t); next.push(t); }
        }
    frontier = next;
  }
  return [...out];
}

/** Dari satu batang kata, turunkan bentuk jadzr yang mungkin beserta penaltinya (bentuk apa adanya = 0). */
function rootShapes(stem: string): [string, number][] {
  const out: [string, number][] = [];
  if (stem.length >= 3 && stem.length <= 5) out.push([stem, 0]);
  if (stem.length === 2) out.push([stem + stem[1], 1.5]); // مد -> مدد

  // buang satu huruf illat di dalam kata (كتاب -> كتب, كاتب -> كتب, جدول -> جدل)
  if (stem.length >= 4)
    for (let i = 1; i < stem.length - 1; i++)
      if (WEAK.has(stem[i])) out.push([stem.slice(0, i) + stem.slice(i + 1), 1.5]);

  // ganti huruf illat dengan saudaranya (قال -> قول/قيل, دعا -> دعو/دعي)
  if (stem.length === 3) {
    for (const i of [0, 1, 2].filter((k) => WEAK.has(stem[k])))
      for (const alt of ["و", "ي"]) if (alt !== stem[i]) out.push([stem.slice(0, i) + alt + stem.slice(i + 1), 1.5]);
    // fi'il mitsal yang huruf pertamanya gugur di mudhari' (يعد -> وعد)
    if (!WEAK.has(stem[0])) { out.push(["و" + stem, 2]); out.push(["ي" + stem, 2]); }
  }
  // dua huruf + illat akhir yang gugur (يد -> يدي, اب -> ابو)
  if (stem.length === 2) { out.push([stem + "و", 2]); out.push([stem + "ي", 2]); }
  return out;
}

export function generateRootCandidates(input: string, max = 60): string[] {
  const w = normalizeRoot(input);
  if (w.length < 2) return [];
  const cost = new Map<string, number>();
  const add = (c: string, k: number) => {
    if (c.length < 3 || c.length > 5) return;
    if (!cost.has(c) || cost.get(c)! > k) cost.set(c, k);
  };

  if (w.length <= 5) add(w, -1); // kata itu sendiri selalu di depan
  // biaya = jumlah huruf yang dikupas + penalti bentuk; kupasan lebih sedikit diutamakan
  for (const a of stripPrefixes(w))
    for (const b of stripSuffixes(a))
      for (const [shape, penalty] of rootShapes(b)) add(shape, w.length - b.length + penalty);

  return [...cost.entries()]
    .sort((x, y) => x[1] - y[1]) // sort stabil: urutan sisipan jadi pemutus seri
    .map(([c]) => c)
    .slice(0, max);
}
