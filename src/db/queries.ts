import { sql } from "drizzle-orm";
import { db } from "./index";

/** Semua nilai pengguna masuk lewat parameter terikat (sql`${...}`), tidak pernah digabung ke string SQL. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");
const list = (items: string[]) => sql.join(items.map((i) => sql`${i}`), sql`, `);

export type RootHit = {
  rootKey: string;
  bab: string | null;
  fasl: string | null;
  volume: number | null;
  pageStart: number | null;
  entries: number;
};

const ROOT_HIT_COLS = sql`
  r.root_key AS "rootKey",
  (array_agg(e.bab ORDER BY e.order_in_source))[1] AS bab,
  (array_agg(e.fasl ORDER BY e.order_in_source))[1] AS fasl,
  (array_agg(e.volume ORDER BY e.order_in_source))[1] AS volume,
  (array_agg(e.page_start ORDER BY e.order_in_source))[1] AS "pageStart",
  count(e.id)::int AS entries`;

export async function findRootsByNormalized(norm: string): Promise<RootHit[]> {
  const res = await db.execute(sql`
    SELECT ${ROOT_HIT_COLS} FROM roots r JOIN root_entries e ON e.root_id = r.id
    WHERE r.root_normalized = ${norm} GROUP BY r.id ORDER BY min(e.order_in_source)`);
  return res.rows as RootHit[];
}

/** Kandidat dari heuristik; urutan hasil mengikuti peringkat kandidat. */
export async function findRootsByCandidates(candidates: string[]): Promise<RootHit[]> {
  if (candidates.length === 0) return [];
  const res = await db.execute(sql`
    SELECT ${ROOT_HIT_COLS}, r.root_normalized AS norm FROM roots r JOIN root_entries e ON e.root_id = r.id
    WHERE r.root_normalized IN (${list(candidates)}) GROUP BY r.id`);
  const rows = res.rows as (RootHit & { norm: string })[];
  return rows
    .sort((a, b) => candidates.indexOf(a.norm) - candidates.indexOf(b.norm) || a.rootKey.localeCompare(b.rootKey))
    .map(({ norm, ...hit }) => { void norm; return hit; });
}

export async function suggestRoots(prefixNorm: string, limit = 8): Promise<string[]> {
  const res = await db.execute(sql`
    SELECT root_key AS "rootKey" FROM roots
    WHERE root_normalized LIKE ${escapeLike(prefixNorm) + "%"}
    ORDER BY letter_count, root_key LIMIT ${limit}`);
  return (res.rows as { rootKey: string }[]).map((r) => r.rootKey);
}

export type TextHit = { rootKey: string; order: number; volume: number | null; page: number | null; position: number; text: string; blockType: string };

export async function searchText(qNorm: string, page: number, pageSize = 20) {
  const pattern = "%" + escapeLike(qNorm) + "%";
  const [rows, cnt] = await Promise.all([
    db.execute(sql`
      SELECT r.root_key AS "rootKey", e.order_in_source AS "order", e.volume, b.page, b.position, b.text, b.block_type AS "blockType"
      FROM entry_blocks b JOIN root_entries e ON e.id = b.root_entry_id JOIN roots r ON r.id = e.root_id
      WHERE b.text_normalized LIKE ${pattern}
      ORDER BY e.order_in_source, b.position LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`),
    db.execute(sql`SELECT count(*)::int AS n FROM (SELECT 1 FROM entry_blocks WHERE text_normalized LIKE ${pattern} LIMIT 1001) t`),
  ]);
  const n = (cnt.rows[0] as { n: number }).n;
  return { results: rows.rows as TextHit[], total: Math.min(n, 1000), capped: n > 1000 };
}

export type EntryRow = {
  id: number; order: number; bab: string | null; fasl: string | null; volume: number | null;
  pageStart: number | null; pageEnd: number | null;
  dictSlug: string; dictNameAr: string; dictNameId: string | null; author: string | null; edition: string | null; publisher: string | null;
};
export type QuoteRow = { start: number; end: number; refs: string[] };
export type BlockRow = { entryId: number; position: number; text: string; blockType: string; page: number | null; quotes: QuoteRow[] };

export async function getRoot(rootKey: string) {
  const entriesRes = await db.execute(sql`
    SELECT e.id, e.order_in_source AS "order", e.bab, e.fasl, e.volume, e.page_start AS "pageStart", e.page_end AS "pageEnd",
           d.id AS "dictId", d.slug AS "dictSlug", d.name_ar AS "dictNameAr", d.name_id AS "dictNameId", d.author, d.edition, d.publisher
    FROM root_entries e JOIN roots r ON r.id = e.root_id JOIN dictionaries d ON d.id = e.dictionary_id
    WHERE r.root_key = ${rootKey} ORDER BY d.id, e.order_in_source`);
  const entries = entriesRes.rows as (EntryRow & { dictId: number })[];
  if (entries.length === 0) return null;

  const ids = entries.map((e) => sql`${e.id}`);
  const blocksRes = await db.execute(sql`
    SELECT root_entry_id AS "entryId", position, text, block_type AS "blockType", page
    FROM entry_blocks WHERE root_entry_id IN (${sql.join(ids, sql`, `)}) ORDER BY root_entry_id, position`);

  const quotesRes = await db.execute(sql`
    SELECT b.root_entry_id AS "entryId", b.position, q.start_offset AS start, q.end_offset AS "end", q.refs
    FROM block_quotes q JOIN entry_blocks b ON b.id = q.block_id
    WHERE b.root_entry_id IN (${sql.join(ids, sql`, `)}) ORDER BY b.root_entry_id, b.position, q.start_offset`);
  const quoteMap = new Map<string, QuoteRow[]>();
  for (const q of quotesRes.rows as { entryId: number; position: number; start: number; end: number; refs: string }[]) {
    const k = `${q.entryId}:${q.position}`;
    const arr = quoteMap.get(k) ?? [];
    arr.push({ start: q.start, end: q.end, refs: q.refs.split(",") });
    quoteMap.set(k, arr);
  }
  const blocks: BlockRow[] = (blocksRes.rows as Omit<BlockRow, "quotes">[]).map((b) => ({ ...b, quotes: quoteMap.get(`${b.entryId}:${b.position}`) ?? [] }));

  const first = entries[0];
  const [prev, next] = await Promise.all([
    db.execute(sql`SELECT r.root_key AS "rootKey" FROM root_entries e JOIN roots r ON r.id = e.root_id
      WHERE e.dictionary_id = ${first.dictId} AND e.order_in_source < ${first.order} ORDER BY e.order_in_source DESC LIMIT 1`),
    db.execute(sql`SELECT r.root_key AS "rootKey" FROM root_entries e JOIN roots r ON r.id = e.root_id
      WHERE e.dictionary_id = ${first.dictId} AND e.order_in_source > ${first.order} ORDER BY e.order_in_source LIMIT 1`),
  ]);
  return {
    rootKey,
    entries,
    blocks,
    prev: (prev.rows[0] as { rootKey: string } | undefined)?.rootKey ?? null,
    next: (next.rows[0] as { rootKey: string } | undefined)?.rootKey ?? null,
  };
}

export type VerseCitation = { rootKey: string; order: number; volume: number | null; page: number | null; position: number; text: string; start: number; end: number };

/** Paragraf Lisan yang mengutip ayat tertentu (ref berbentuk "2:255"; sudah divalidasi pemanggil). */
export async function getCitationsOfVerse(ref: string, limit = 50): Promise<VerseCitation[]> {
  const res = await db.execute(sql`
    SELECT r.root_key AS "rootKey", e.order_in_source AS "order", e.volume, b.page, b.position, b.text,
           q.start_offset AS start, q.end_offset AS "end"
    FROM block_quotes q JOIN entry_blocks b ON b.id = q.block_id
    JOIN root_entries e ON e.id = b.root_entry_id JOIN roots r ON r.id = e.root_id
    WHERE ',' || q.refs || ',' LIKE ${"%," + ref + ",%"}
    ORDER BY e.order_in_source, b.position LIMIT ${limit}`);
  return res.rows as VerseCitation[];
}

export async function getDictionaries() {
  const res = await db.execute(sql`
    SELECT d.slug, d.name_ar AS "nameAr", d.name_id AS "nameId", d.author, d.death_year_h AS "deathYearH", d.edition, d.publisher, d.license,
           d.source_url AS "sourceUrl", (SELECT count(*)::int FROM root_entries e WHERE e.dictionary_id = d.id) AS entries
    FROM dictionaries d ORDER BY d.id`);
  return res.rows as { slug: string; nameAr: string; nameId: string | null; author: string | null; deathYearH: number | null; edition: string | null; publisher: string | null; license: string; sourceUrl: string | null; entries: number }[];
}
