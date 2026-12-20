/**
 * Memuat hasil parser (NDJSON) ke PostgreSQL.
 * Pakai: DATABASE_URL=... node --experimental-strip-types scripts/ingest/load.ts data/out/lisan.ndjson
 * Aman dijalankan ulang: entri kamus ini dihapus dulu lalu dimuat ulang dalam satu transaksi.
 */
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import pg from "pg";
import { rootKey } from "../../src/lib/arabic/normalize.ts";

const file = process.argv[2];
if (!file || !process.env.DATABASE_URL) { console.error("Usage: DATABASE_URL=... load.ts <file.ndjson>"); process.exit(1); }

const DICT = {
  slug: "lisan-alarab-dar-sadir",
  nameAr: "لسان العرب",
  nameId: "Lisan al-'Arab",
  author: "ابن منظور",
  deathYearH: 711,
  edition: "الثالثة - 1414 هـ",
  publisher: "دار صادر - بيروت",
  license: "personal-use-only (OpenITI/Shamela; hak cipta edisi di penerbit, jangan dipublikasikan)",
  sourceUrl: "https://github.com/OpenITI/RELEASE (0711IbnManzurIfriqi.LisanCarab.Shamela0001687-ara1)",
};

type Quote = { start: number; end: number; refs: string[]; words: number };
type Block = { position: number; text: string; textNormalized: string; blockType: string; page: number | null; quotes?: Quote[] };
type Entry = { order: number; root: string; rootNormalized: string; bab: string | null; fasl: string | null; volume: number | null; pageStart: number | null; pageEnd: number | null; blocks: Block[] };

const entries: Entry[] = [];
for await (const line of createInterface({ input: createReadStream(file, "utf-8") })) if (line.trim()) entries.push(JSON.parse(line));

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN");
  const d = await client.query(
    `INSERT INTO dictionaries (slug,name_ar,name_id,author,death_year_h,edition,publisher,license,source_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT (slug) DO UPDATE SET license = EXCLUDED.license RETURNING id`,
    [DICT.slug, DICT.nameAr, DICT.nameId, DICT.author, DICT.deathYearH, DICT.edition, DICT.publisher, DICT.license, DICT.sourceUrl],
  );
  const dictId: number = d.rows[0].id;
  await client.query("DELETE FROM root_entries WHERE dictionary_id = $1", [dictId]); // blok ikut terhapus (cascade)

  // 1. roots (unik per rootKey)
  const roots = new Map<string, { norm: string }>();
  for (const e of entries) { const k = rootKey(e.root); if (k && !roots.has(k)) roots.set(k, { norm: e.rootNormalized }); }
  const keys = [...roots.keys()];
  await client.query(
    `INSERT INTO roots (root_key, root_normalized, letter_count)
     SELECT * FROM unnest($1::text[], $2::text[], $3::int[]) ON CONFLICT (root_key) DO NOTHING`,
    [keys, keys.map((k) => roots.get(k)!.norm), keys.map((k) => k.length)],
  );
  const idRows = await client.query("SELECT id, root_key FROM roots WHERE root_key = ANY($1)", [keys]);
  const rootId = new Map<string, number>(idRows.rows.map((r) => [r.root_key, r.id]));

  // 2. root_entries + 3. entry_blocks, per batch
  const BATCH = 500;
  let blockCount = 0;
  let quoteCount = 0;
  for (let i = 0; i < entries.length; i += BATCH) {
    const part = entries.slice(i, i + BATCH).filter((e) => rootKey(e.root));
    const ins = await client.query(
      `INSERT INTO root_entries (dictionary_id, root_id, bab, fasl, order_in_source, volume, page_start, page_end)
       SELECT $1, * FROM unnest($2::int[], $3::text[], $4::text[], $5::int[], $6::int[], $7::int[], $8::int[])
       RETURNING id, order_in_source`,
      [dictId, part.map((e) => rootId.get(rootKey(e.root))), part.map((e) => e.bab), part.map((e) => e.fasl),
       part.map((e) => e.order), part.map((e) => e.volume), part.map((e) => e.pageStart), part.map((e) => e.pageEnd)],
    );
    const entryId = new Map<number, number>(ins.rows.map((r) => [r.order_in_source, r.id]));
    const eid: number[] = [], pos: number[] = [], txt: string[] = [], nrm: string[] = [], typ: string[] = [], pg_: (number | null)[] = [];
    for (const e of part) for (const b of e.blocks) {
      eid.push(entryId.get(e.order)!); pos.push(b.position); txt.push(b.text); nrm.push(b.textNormalized); typ.push(b.blockType); pg_.push(b.page);
    }
    const ret = await client.query(
      `INSERT INTO entry_blocks (root_entry_id, position, text, text_normalized, block_type, page)
       SELECT * FROM unnest($1::int[], $2::int[], $3::text[], $4::text[], $5::text[], $6::int[])
       RETURNING id, root_entry_id, position`,
      [eid, pos, txt, nrm, typ, pg_],
    );
    const blockId = new Map<string, number>(ret.rows.map((r) => [`${r.root_entry_id}:${r.position}`, r.id]));
    const qb: number[] = [], qs: number[] = [], qe: number[] = [], qr: string[] = [], qw: number[] = [];
    for (const e of part) for (const b of e.blocks) for (const q of b.quotes ?? []) {
      qb.push(blockId.get(`${entryId.get(e.order)}:${b.position}`)!); qs.push(q.start); qe.push(q.end); qr.push(q.refs.join(",")); qw.push(q.words);
    }
    if (qb.length) {
      await client.query(
        `INSERT INTO block_quotes (block_id, start_offset, end_offset, kind, refs, words)
         SELECT a, b, c, 'ayat', d, e FROM unnest($1::int[], $2::int[], $3::int[], $4::text[], $5::int[]) AS t(a, b, c, d, e)`,
        [qb, qs, qe, qr, qw],
      );
      quoteCount += qb.length;
    }
    blockCount += eid.length;
  }
  await client.query("COMMIT");
  console.log(`OK: ${keys.length} jadzr unik, ${entries.length} entri, ${blockCount} blok, ${quoteCount} kutipan ayat`);
} catch (err) {
  await client.query("ROLLBACK");
  throw err;
} finally {
  await client.end();
}
