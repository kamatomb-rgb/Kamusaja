import { test } from "node:test";
import assert from "node:assert/strict";
import { buildGroups } from "../src/lib/arabic/segments.ts";

const flat = (g: { pieces: { text: string }[] }[]) => g.flatMap((x) => x.pieces.map((p) => p.text)).join("");

test("teks utuh dipertahankan dengan sorotan dan kutipan sekaligus", () => {
  const text = "وفي التنزيل: اهدنا الصراط المستقيم؛ أي دلنا على الصراط";
  const start = text.indexOf("اهدنا"), end = start + "اهدنا الصراط المستقيم".length;
  const g = buildGroups(text, "الصراط", [{ start, end, refs: ["1:6"] }]);
  assert.equal(flat(g), text);
  const q = g.find((x) => x.quote);
  assert.ok(q && q.pieces.some((p) => p.match && p.text === "الصراط"));
  assert.ok(g.filter((x) => !x.quote).some((x) => x.pieces.some((p) => p.match)));
});
test("tanpa kutipan dan tanpa query hanya satu kelompok", () => {
  const g = buildGroups("نص قصير", undefined, []);
  assert.equal(g.length, 1);
  assert.equal(g[0].quote, null);
});
test("kutipan tumpang tindih dibuang dan rentang tidak valid diabaikan", () => {
  const g = buildGroups("abcdef", undefined, [{ start: 0, end: 4, refs: ["1:1"] }, { start: 2, end: 5, refs: ["1:2"] }, { start: 9, end: 20, refs: ["1:3"] }]);
  assert.equal(g.filter((x) => x.quote).length, 1);
  assert.equal(flat(g), "abcdef");
});
