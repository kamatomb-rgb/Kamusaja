import { test } from "node:test";
import assert from "node:assert/strict";
import { highlightSegments, snippet } from "../src/lib/arabic/highlight.ts";

const joined = (s: { text: string }[]) => s.map((x) => x.text).join("");

test("menyorot kata berharakat dengan query polos dan teks asli tidak berubah", () => {
  const text = "الكِتَابُ: مَعْرُوفٌ، والجمع كُتُبٌ.";
  const segs = highlightSegments(text, "كتاب");
  assert.equal(joined(segs), text);
  const hit = segs.filter((s) => s.match).map((s) => s.text);
  assert.deepEqual(hit, ["كِتَابُ"]);
});
test("frasa lintas tanda baca", () => {
  const text = "الكتابُ: معروفٌ، والجمع";
  const hit = highlightSegments(text, "الكتاب معروف").filter((s) => s.match).map((s) => s.text);
  assert.equal(hit.length, 1);
  assert.ok(hit[0].startsWith("الكتاب") && hit[0].includes("معروف"));
});
test("varian alif/hamza dicocokkan", () => {
  const hit = highlightSegments("قال أَحْمَدُ", "احمد").filter((s) => s.match).map((s) => s.text);
  assert.deepEqual(hit, ["أَحْمَدُ"]);
});
test("tanpa kecocokan mengembalikan satu segmen utuh", () => {
  assert.deepEqual(highlightSegments("نص", "xyz"), [{ text: "نص", match: false }]);
});
test("cuplikan memotong teks panjang di sekitar kecocokan", () => {
  const long = "كلمة ".repeat(200) + "المطلوب" + " كلمة".repeat(200);
  const s = snippet(long, "المطلوب", 60);
  assert.ok(joined(s).length < 200);
  assert.ok(s.some((x) => x.match && x.text === "المطلوب"));
});
