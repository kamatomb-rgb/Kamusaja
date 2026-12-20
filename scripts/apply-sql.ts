// Menjalankan berkas SQL tanpa perlu psql. Pakai: DATABASE_URL=... node --experimental-strip-types scripts/apply-sql.ts drizzle/0001_search_indexes.sql
import { readFileSync } from "node:fs";
import pg from "pg";
const file = process.argv[2];
if (!file || !process.env.DATABASE_URL) { console.error("Usage: DATABASE_URL=... apply-sql.ts <file.sql>"); process.exit(1); }
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try { await client.query(readFileSync(file, "utf-8")); console.log(`OK: ${file}`); } finally { await client.end(); }
