import { readFileSync } from "node:fs";
import path from "node:path";

type RawSurah = { id: number; name: string; transliteration: string; total_verses: number; verses: { id: number; text: string; translation?: string }[] };
let cache: { ar: RawSurah[]; id: RawSurah[] } | null = null;

function load() {
  if (!cache) {
    const dir = path.join(process.cwd(), "data", "quran");
    cache = {
      ar: JSON.parse(readFileSync(path.join(dir, "quran.json"), "utf-8")),
      id: JSON.parse(readFileSync(path.join(dir, "quran_id.json"), "utf-8")),
    };
  }
  return cache;
}

export function getVerse(surah: number, ayah: number) {
  if (!Number.isInteger(surah) || !Number.isInteger(ayah)) return null;
  const { ar, id } = load();
  const s = ar[surah - 1];
  const v = s?.verses[ayah - 1];
  if (!s || !v) return null;
  return {
    surah, ayah, surahName: s.name, surahLatin: s.transliteration, total: s.total_verses,
    text: v.text, translation: id[surah - 1]?.verses[ayah - 1]?.translation ?? null,
  };
}

export function parseRef(ref: string): [number, number] | null {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(ref);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
