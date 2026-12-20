# Lisan: perpustakaan leksikon Arab klasik (pemakaian pribadi)

Pembaca dan pencari **Lisan al-'Arab** (Ibn Manzhur, edisi Dar Shadir): 9.155 entri jadzr, 133.396 paragraf,
lengkap dengan rujukan jilid dan halaman.

## Menjalankan
Prasyarat: Node 22+, git, dan PostgreSQL 16 (paling mudah lewat Docker). Pengguna Windows: pakai WSL atau Git Bash.

```bash
git clone <url-repo-ini> lisan && cd lisan
npm install
docker compose up -d                         # PostgreSQL lokal (atau pakai PostgreSQL Anda sendiri, lihat catatan)
cp .env.example .env.local
export DATABASE_URL=postgres://lexi:lexi@localhost:5432/lexicon   # untuk skrip impor
npm run setup:data                           # unduh teks Lisan, parse, tandai ayat, muat ke database (~30 detik)
npm run dev                                  # buka http://localhost:3000
```

Tanpa Docker: buat pengguna dan database sendiri (`CREATE USER lexi WITH PASSWORD 'lexi' SUPERUSER; CREATE DATABASE lexicon OWNER lexi;`).
Pengguna superuser dibutuhkan untuk ekstensi `pg_trgm`; pakai hanya di database lokal. Uji: `npm test`.

## Fitur
- Pencarian jadzr langsung (autocomplete, bisa dipakai dengan keyboard dan pembaca layar).
- Tebakan jadzr dari kata turunan (heuristik; selalu berupa daftar kandidat).
- Pencarian teks penuh tahan harakat, variasi alif/hamzah/ya/ta marbuthah, dan tanda baca.
- Pembaca jadzr: label jilid/halaman, tautan per paragraf, sorotan kata, ukuran teks Arab yang bisa diatur, mode gelap.
- **Kutipan ayat** terdeteksi otomatis (4.684 kutipan) dengan rujukan surah:ayat, halaman ayat berisi teks Utsmani,
  terjemah Kemenag RI, dan daftar paragraf Lisan yang mengutipnya.
- Catatan dan penanda per paragraf, disimpan lokal di peramban, dengan ekspor/impor JSON.
- Keyboard Arab di layar.

## Struktur
```
src/app/            halaman: beranda, search, root/[key], ayat/[surah]/[ayah], catatan, about/sources, api/*
src/components/     layout, search (combobox + keyboard), reader (pembaca, catatan), notes, ui
src/lib/arabic/     normalize, root-candidates, highlight, quran-match, segments (logika murni, diuji)
src/db/             skema Drizzle dan query (semua parameter terikat)
scripts/            setup-data.sh, ingest/ (parser Lisan, penanda ayat, loader), apply-sql.ts
data/quran/         teks Al-Qur'an dan terjemah Indonesia (CC BY-SA 4.0)
tests/              31 tes unit
```

## Keamanan
Validasi Zod di semua input, query SQL terparameter dan wildcard LIKE di-escape, tidak ada HTML mentah,
header keamanan + CSP, rate limit (30/menit pencarian, 120/menit saran), `robots` melarang semua mesin pencari,
dan docker-compose hanya membuka database ke localhost.

## Batasan yang perlu diketahui
- **Hak cipta**: teks edisi Dar Shadir milik penerbit. Pakai pribadi saja, jangan dipublikasikan atau dibuka ke publik.
- **CSP** memakai `'unsafe-inline'` untuk skrip karena skrip tema dan hidrasi Next.js bersifat inline. Pengetatan dengan
  nonce lewat `proxy.ts` mungkin dilakukan, tetapi membuat semua halaman dirender dinamis.
- **Halaman 404 dari `notFound()`** pada rute dinamis dikirim Next.js 16 sebagai cangkang kosong yang diisi JavaScript
  (status HTTP tetap 404). Tanpa JavaScript halaman itu kosong.
- Penanda ayat dan tebakan jadzr adalah heuristik dan bisa keliru. Kutipan yang cocok dengan beberapa ayat menampilkan semuanya.
- Syair ditandai dengan heuristik pemisah; hadis belum ditandai. Catatan kaki asli kitab tidak ada di sumber teks.
- Rate limit disimpan di memori satu proses. Untuk beberapa server perlu penyimpanan bersama.
- Belum ada kamus kedua dan belum ada lapisan terjemah Indonesia untuk uraian. Parser `scripts/ingest/lisan-alarab.ts`
  khusus format OpenITI Lisan; kamus lain perlu parser sendiri dengan skema output yang sama.

## Sumber dan atribusi
- Lisan al-'Arab: OpenITI (Shamela 1687), edisi Dar Shadir, Beirut, cet. 3, 1414 H.
- Al-Qur'an dan terjemah: paket `quran-json` (Risan Bagja Pradana), dari The Noble Qur'an Encyclopedia, CC BY-SA 4.0.

## Lisensi
Kode di repositori ini belum memiliki lisensi; tambahkan berkas LICENSE sesuai pilihan Anda. `data/quran/` berlisensi
CC BY-SA 4.0 (lihat `data/quran/LICENSE.txt`). Teks Lisan al-'Arab tidak disertakan dan diunduh oleh `npm run setup:data`.
