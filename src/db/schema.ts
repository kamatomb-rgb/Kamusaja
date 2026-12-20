import { pgTable, serial, text, integer, smallint, real, varchar, index, uniqueIndex } from "drizzle-orm/pg-core";

export const dictionaries = pgTable("dictionaries", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameId: text("name_id"),
  author: text("author"),
  deathYearH: smallint("death_year_h"),
  edition: text("edition"),
  publisher: text("publisher"),
  license: text("license").notNull().default("unknown"), // wajib diisi sebelum teks dipublikasikan
  sourceUrl: text("source_url"),
});

export const roots = pgTable(
  "roots",
  {
    id: serial("id").primaryKey(),
    rootKey: varchar("root_key", { length: 16 }).notNull(), // tanpa harakat, hamza dipertahankan
    rootNormalized: varchar("root_normalized", { length: 16 }).notNull(), // untuk pencarian
    letterCount: smallint("letter_count").notNull(),
  },
  (t) => [uniqueIndex("roots_key_uq").on(t.rootKey), index("roots_normalized_idx").on(t.rootNormalized)],
);

export const rootEntries = pgTable(
  "root_entries",
  {
    id: serial("id").primaryKey(),
    dictionaryId: integer("dictionary_id").notNull().references(() => dictionaries.id),
    rootId: integer("root_id").notNull().references(() => roots.id),
    bab: varchar("bab", { length: 64 }),
    fasl: varchar("fasl", { length: 64 }),
    orderInSource: integer("order_in_source").notNull(),
    volume: smallint("volume"),
    pageStart: integer("page_start"),
    pageEnd: integer("page_end"),
  },
  (t) => [
    uniqueIndex("root_entries_dict_root_uq").on(t.dictionaryId, t.rootId, t.orderInSource),
    index("root_entries_root_idx").on(t.rootId),
  ],
);

export const entryBlocks = pgTable(
  "entry_blocks",
  {
    id: serial("id").primaryKey(),
    rootEntryId: integer("root_entry_id").notNull().references(() => rootEntries.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
    textNormalized: text("text_normalized").notNull(),
    blockType: varchar("block_type", { length: 16 }).notNull().default("uraian"), // uraian | ayat | hadis | syair
    page: integer("page"),
  },
  (t) => [uniqueIndex("entry_blocks_pos_uq").on(t.rootEntryId, t.position)],
);

export const wordForms = pgTable(
  "word_forms",
  {
    id: serial("id").primaryKey(),
    form: text("form").notNull(),
    formNormalized: text("form_normalized").notNull(),
    rootId: integer("root_id").notNull().references(() => roots.id),
    confidence: real("confidence").notNull().default(0.5),
    source: varchar("source", { length: 32 }).notNull().default("heuristic"),
  },
  (t) => [index("word_forms_norm_idx").on(t.formNormalized)],
);

/** Kutipan di dalam blok teks (saat ini: ayat Al-Qur'an). Offset memakai indeks karakter teks asli blok. */
export const blockQuotes = pgTable(
  "block_quotes",
  {
    id: serial("id").primaryKey(),
    blockId: integer("block_id").notNull().references(() => entryBlocks.id, { onDelete: "cascade" }),
    startOffset: integer("start_offset").notNull(),
    endOffset: integer("end_offset").notNull(),
    kind: varchar("kind", { length: 8 }).notNull().default("ayat"),
    refs: text("refs").notNull(), // "2:255" atau "2:8,29:10" bila cocok dengan beberapa ayat
    words: smallint("words").notNull(),
  },
  (t) => [index("block_quotes_block_idx").on(t.blockId), index("block_quotes_refs_idx").on(t.refs)],
);
