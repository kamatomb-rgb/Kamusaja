/**
 * Satu-satunya sumber kebenaran normalisasi teks Arab.
 * Dipakai oleh script impor, API pencarian, dan penyorotan agar hasilnya selalu konsisten.
 */

const TASHKEEL = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g; // harakat, syaddah, sukun, tanda Qur'an kecil
const TATWEEL = /\u0640/g;
const ARABIC_INDIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;

const LETTER_MAP: Record<string, string> = {
  "\u0623": "\u0627", // أ -> ا
  "\u0625": "\u0627", // إ -> ا
  "\u0622": "\u0627", // آ -> ا
  "\u0671": "\u0627", // ٱ -> ا
  "\u0649": "\u064A", // ى -> ي
  "\u0629": "\u0647", // ة -> ه
  "\u0624": "\u0648", // ؤ -> و
  "\u0626": "\u064A", // ئ -> ي
};

/** Untuk pencarian: buang harakat dan tatwil, samakan varian huruf, rapikan spasi. */
export function normalizeArabic(input: string): string {
  return input
    .normalize("NFKC")
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) & 0xf))
    .replace(TASHKEEL, "")
    .replace(TATWEEL, "")
    .replace(/[\u0623\u0625\u0622\u0671\u0649\u0629\u0624\u0626]/g, (c) => LETTER_MAP[c])
    .replace(/\s+/g, " ")
    .trim();
}

/** Untuk jadzr: hanya huruf Arab. "ك-ت-ب", "ك ت ب", "كَتَبَ" semuanya menjadi "كتب". */
export function normalizeRoot(input: string): string {
  return normalizeArabic(input).replace(/[^\u0621-\u064A]/g, "");
}

export function isArabicQuery(input: string): boolean {
  return /[\u0600-\u06FF]/.test(input);
}

/** Jadzr valid berisi 3 sampai 5 huruf (tsulatsi, ruba'i, khumasi). */
export function isPlausibleRoot(root: string): boolean {
  return root.length >= 3 && root.length <= 5;
}

/**
 * Kunci jadzr: harakat dibuang tetapi bentuk hamza dipertahankan, sehingga
 * بدأ dan بدا tetap dua jadzr berbeda. Dipakai sebagai kunci unik tabel roots.
 */
export function rootKey(input: string): string {
  return input
    .normalize("NFKC")
    .replace(TASHKEEL, "")
    .replace(TATWEEL, "")
    .replace(/[^\u0621-\u064A]/g, "");
}

/**
 * Untuk pencarian teks penuh: seperti normalizeArabic, lalu tanda baca diganti spasi
 * (titik dua, koma Arab ، ؛ ؟, tanda kutip «», dst.) agar frasa tetap cocok.
 * Dipakai sama persis untuk teks yang diindeks dan untuk query pengguna.
 */
export function normalizeText(input: string): string {
  return normalizeArabic(input)
    .replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
