-- Jalankan setelah migrasi tabel. Indeks pencarian teks penuh dan fuzzy.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS entry_blocks_trgm_idx ON entry_blocks USING gin (text_normalized gin_trgm_ops);
CREATE INDEX IF NOT EXISTS word_forms_trgm_idx ON word_forms USING gin (form_normalized gin_trgm_ops);
