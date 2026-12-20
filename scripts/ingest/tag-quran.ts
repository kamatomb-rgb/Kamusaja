/**
 * Menandai kutipan ayat di hasil parser.
 * Pakai: node --experimental-strip-types scripts/ingest/tag-quran.ts data/out/lisan.ndjson data/out/lisan.tagged.ndjson
 */
import { readFileSync, writeFileSync } from "node:fs";
import { buildIndex, findQuotes, type Verse } from "../../src/lib/arabic/quran-match.ts";

const [, , input, output] = process.argv;
if (!input || !output) { console.error("Usage: tag-quran.ts <in.ndjson> <out.ndjson>"); process.exit(1); }

const quran = JSON.parse(readFileSync("data/quran/quran.json", "utf-8")) as { id: number; verses: { id: number; text: string }[] }[];
const verses: Verse[] = quran.flatMap((s) => s.verses.map((v) => ({ ref: `${s.id}:${v.id}`, text: v.text })));
if (verses.length !== 6236) throw new Error(`Jumlah ayat tidak sesuai: ${verses.length}`);
const index = buildIndex(verses, 4);

let blocks = 0, tagged = 0, quotes = 0, ambiguous = 0;
const out: string[] = [];
for (const line of readFileSync(input, "utf-8").split("\n")) {
  if (!line.trim()) continue;
  const e = JSON.parse(line);
  for (const b of e.blocks) {
    blocks++;
    const q = b.blockType === "syair" ? [] : findQuotes(b.text, index);
    if (q.length) { b.quotes = q.map(({ start, end, refs, words }) => ({ start, end, refs, words })); tagged++; quotes += q.length; ambiguous += q.filter((x) => x.refs.length > 1).length; }
  }
  out.push(JSON.stringify(e));
}
writeFileSync(output, out.join("\n") + "\n");
console.log(JSON.stringify({ blocks, blocksWithQuotes: tagged, quotes, ambiguousQuotes: ambiguous }));
