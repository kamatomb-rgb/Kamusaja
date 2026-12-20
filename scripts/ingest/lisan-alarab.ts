/**
 * Parser Lisan al-'Arab (OpenITI mARkdown, edisi Dar Shadir via Shamela 1687).
 * Pakai: node --experimental-strip-types scripts/ingest/lisan-alarab.ts <input> <output.ndjson> <report.json>
 *
 * Penanda yang dipakai:
 *   ### | حرف X     -> bab        ### || فصل X   -> fasl
 *   ### $  جذر: ... -> awal entri jadzr
 *   # ...           -> awal paragraf     ~~ ...  -> lanjutan paragraf
 *   PageV01P039     -> jilid 1, halaman 39 (bisa muncul di tengah baris)
 *   msNNNNN         -> penanda internal OpenITI (dibuang)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { normalizeText, normalizeRoot, isPlausibleRoot } from "../../src/lib/arabic/normalize.ts";

const [, , input, outPath, reportPath] = process.argv;
if (!input || !outPath || !reportPath) {
  console.error("Usage: lisan-alarab.ts <input> <output.ndjson> <report.json>");
  process.exit(1);
}

type Block = { position: number; text: string; textNormalized: string; blockType: "uraian" | "syair"; page: number | null };
type Entry = {
  order: number; root: string; rootNormalized: string; bab: string | null; fasl: string | null;
  volume: number | null; pageStart: number | null; pageEnd: number | null; blocks: Block[];
};

const PAGE_RE = /PageV(\d+)P(\d+)/g;
const MS_RE = /\bms\d+\b/g;

const lines = readFileSync(input, "utf-8").split("\n");
const headerEnd = lines.findIndex((l) => l.startsWith("#META#Header#End#"));
if (headerEnd < 0) throw new Error("Header OpenITI tidak ditemukan; format file tidak dikenali");

let bab: string | null = null;
let fasl: string | null = null;
let volume: number | null = null;
let page: number | null = null;
let current: Entry | null = null;
let para: { text: string; page: number | null } | null = null;
let order = 0;
let started = false;

const entries: Entry[] = [];
const anomalies: { line: number; kind: string; detail: string }[] = [];

function cleanLine(raw: string): string {
  let s = raw.replace(MS_RE, " ");
  s = s.replace(PAGE_RE, (_m, v, p) => { volume = Number(v); page = Number(p); return " "; });
  return s.replace(/\s+/g, " ").trim();
}

function flushPara() {
  if (!current || !para) { para = null; return; }
  const text = para.text.trim();
  if (text) {
    current.blocks.push({
      position: current.blocks.length,
      text,
      textNormalized: normalizeText(text),
      blockType: text.includes(" ... ") ? "syair" : "uraian",
      page: para.page,
    });
  }
  para = null;
}

function closeEntry() {
  flushPara();
  if (current) { current.pageEnd = page; entries.push(current); }
  current = null;
}

for (let i = headerEnd + 1; i < lines.length; i++) {
  const raw = lines[i];
  if (!raw.trim()) continue;

  // Heading bab/fasl
  const h = raw.match(/^### (\|\|?)\s*(.+)$/);
  if (h) {
    closeEntry();
    const title = cleanLine(h[2]);
    // Satu garis tegak = bab, dua = fasl. Di sumber, bab ث ditulis "فصل الثاء المثلثة" dengan satu
    // garis tegak, jadi awalan "فصل" dibuang agar namanya konsisten sebagai nama bab.
    if (h[1] === "||") fasl = title; else { bab = title.replace(/^فصل\s+/, ""); fasl = null; }
    continue;
  }

  // Awal entri jadzr
  const e = raw.match(/^### \$\s*(.+)$/);
  if (e) {
    closeEntry();
    started = true;
    const body = cleanLine(e[1]);
    const colon = body.indexOf(":");
    const rootRaw = colon > 0 ? body.slice(0, colon) : body;
    const rest = colon > 0 ? body.slice(colon + 1).trim() : "";
    const rootNorm = normalizeRoot(rootRaw);
    if (colon < 0) anomalies.push({ line: i + 1, kind: "tanpa-titik-dua", detail: body.slice(0, 60) });
    if (!isPlausibleRoot(rootNorm)) anomalies.push({ line: i + 1, kind: "panjang-jadzr-tidak-lazim", detail: rootRaw.slice(0, 40) });
    current = { order: ++order, root: rootRaw.trim(), rootNormalized: rootNorm, bab, fasl, volume, pageStart: page, pageEnd: null, blocks: [] };
    para = { text: rest, page };
    continue;
  }

  if (!started || !current) continue; // muqaddimah dan bab pembuka tidak diimpor sebagai jadzr

  if (/^#(?!#)/.test(raw)) {
    // "# teks" (normal) atau "#teks" (tanpa spasi, ada beberapa di sumber)
    flushPara();
    para = { text: cleanLine(raw.replace(/^#\s?/, "")), page };
  } else if (raw.startsWith("~~")) {
    const t = cleanLine(raw.slice(2));
    if (!para) para = { text: "", page };
    para.text += (para.text ? " " : "") + t;
  } else if (cleanLine(raw) === "") {
    // baris yang hanya berisi penanda halaman: cleanLine sudah memperbarui jilid/halaman
  } else {
    anomalies.push({ line: i + 1, kind: "baris-tak-dikenal", detail: raw.slice(0, 60) });
  }
}
closeEntry();

writeFileSync(outPath, entries.map((x) => JSON.stringify(x)).join("\n") + "\n");

const perBab: Record<string, number> = {};
for (const x of entries) perBab[x.bab ?? "?"] = (perBab[x.bab ?? "?"] ?? 0) + 1;
const uniqueRoots = new Set(entries.map((x) => x.rootNormalized)).size;
const lenDist: Record<string, number> = {};
for (const x of entries) lenDist[x.rootNormalized.length] = (lenDist[x.rootNormalized.length] ?? 0) + 1;
const empty = entries.filter((x) => x.blocks.length === 0).length;
const noPage = entries.filter((x) => x.pageStart == null).length;
const totalBlocks = entries.reduce((n, x) => n + x.blocks.length, 0);
const kinds: Record<string, number> = {};
for (const a of anomalies) kinds[a.kind] = (kinds[a.kind] ?? 0) + 1;

const report = {
  entries: entries.length, uniqueRoots, totalBlocks, entriesWithoutBlocks: empty, entriesWithoutPage: noPage,
  rootLengthDistribution: lenDist, entriesPerBab: perBab, anomalyCounts: kinds, anomalySamples: anomalies.slice(0, 40),
};
writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report, anomalySamples: undefined, entriesPerBab: undefined }, null, 2));
