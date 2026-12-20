# Impor Lisan al-'Arab

Sumber: OpenITI RELEASE, `0711IbnManzurIfriqi.LisanCarab.Shamela0001687-ara1.mARkdown`
(edisi Dar Shadir, Beirut, cet. 3, 1414 H). Hanya untuk pemakaian pribadi; hak cipta edisi ada pada penerbit.

    git clone --depth 1 --filter=blob:none --sparse https://github.com/OpenITI/RELEASE.git
    cd RELEASE && git sparse-checkout set --no-cone '/data/0711IbnManzurIfriqi/0711IbnManzurIfriqi.LisanCarab/'
    cp data/0711IbnManzurIfriqi/0711IbnManzurIfriqi.LisanCarab/*Shamela0001687-ara1.mARkdown ../data/raw/lisan-dar-sadir.mARkdown

    node --experimental-strip-types scripts/ingest/lisan-alarab.ts data/raw/lisan-dar-sadir.mARkdown data/out/lisan.ndjson data/out/report.json
    npx drizzle-kit push
    psql "$DATABASE_URL" -f drizzle/0001_search_indexes.sql
    DATABASE_URL=... node --experimental-strip-types scripts/ingest/load.ts data/out/lisan.ndjson
