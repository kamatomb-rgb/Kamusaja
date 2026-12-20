import { test } from "node:test";
import assert from "node:assert/strict";
import { buildIndex, findQuotes, skeleton } from "../src/lib/arabic/quran-match.ts";

const verses = [
  { ref: "1:6", text: "ٱهۡدِنَا ٱلصِّرَٰطَ ٱلۡمُسۡتَقِيمَ" },
  { ref: "2:255", text: "ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلۡحَيُّ ٱلۡقَيُّومُ" },
  { ref: "112:1", text: "قُلۡ هُوَ ٱللَّهُ أَحَدٌ" },
];
const idx = buildIndex(verses, 3);

test("kerangka mengabaikan perbedaan rasm alif", () => {
  assert.equal(skeleton("الصِّرَٰطَ").s, skeleton("الصراط").s);
});
test("mendeteksi kutipan dan memetakan kembali ke teks asli", () => {
  const text = "وفي التنزيل: اهدنا الصراط المستقيم؛ أي دلنا.";
  const q = findQuotes(text, idx);
  assert.equal(q.length, 1);
  assert.deepEqual(q[0].refs, ["1:6"]);
  assert.equal(text.slice(q[0].start, q[0].end), "اهدنا الصراط المستقيم");
});
test("kutipan berharakat dan di tengah kalimat", () => {
  const text = "قال: ٱللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الحي القيوم ثم قال غيره";
  const q = findQuotes(text, idx);
  assert.equal(q.length, 1);
  assert.deepEqual(q[0].refs, ["2:255"]);
  assert.ok(text.slice(q[0].start, q[0].end).endsWith("القيوم"));
});
test("teks tanpa ayat tidak menghasilkan kutipan", () => {
  assert.deepEqual(findQuotes("كتب الشيء يكتبه كتبا وكتابا", idx), []);
  assert.deepEqual(findQuotes("", idx), []);
});
