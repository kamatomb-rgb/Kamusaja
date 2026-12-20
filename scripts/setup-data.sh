#!/usr/bin/env bash
# Menyiapkan seluruh data dari nol: unduh teks -> parse -> tandai ayat -> skema -> indeks -> muat.
# Prasyarat: Node 22+, git, dan DATABASE_URL menunjuk ke PostgreSQL yang sudah berjalan.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?Set DATABASE_URL dulu (lihat .env.example)}"
NODE="node --experimental-strip-types --disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON"
RAW=data/raw/lisan-dar-sadir.mARkdown

mkdir -p data/raw data/out
if [ ! -f "$RAW" ]; then
  echo "== Mengunduh Lisan al-'Arab dari OpenITI"
  tmp=$(mktemp -d)
  git clone --depth 1 --filter=blob:none --sparse https://github.com/OpenITI/RELEASE.git "$tmp/r" >/dev/null 2>&1
  git -C "$tmp/r" sparse-checkout set --no-cone '/data/0711IbnManzurIfriqi/0711IbnManzurIfriqi.LisanCarab/' >/dev/null 2>&1
  cp "$tmp/r"/data/0711IbnManzurIfriqi/0711IbnManzurIfriqi.LisanCarab/*Shamela0001687-ara1.mARkdown "$RAW"
  rm -rf "$tmp"
fi

echo "== Parsing";            $NODE scripts/ingest/lisan-alarab.ts "$RAW" data/out/lisan.ndjson data/out/report.json | grep -E '"(entries|uniqueRoots|totalBlocks)"'
echo "== Menandai ayat";      $NODE scripts/ingest/tag-quran.ts data/out/lisan.ndjson data/out/lisan.tagged.ndjson
echo "== Skema database";     npx drizzle-kit push --force >/dev/null
echo "== Indeks pencarian";   $NODE scripts/apply-sql.ts drizzle/0001_search_indexes.sql
echo "== Memuat ke database"; $NODE scripts/ingest/load.ts data/out/lisan.tagged.ndjson
echo "Selesai. Jalankan: npm run dev"
