import { test } from "node:test";
import assert from "node:assert/strict";
import { generateRootCandidates as g } from "../src/lib/arabic/root-candidates.ts";

const has = (word: string, root: string) => assert.ok(g(word).includes(root), `${word} harus menghasilkan ${root}; dapat: ${g(word).slice(0, 12).join(",")}`);

test("kata turunan menghasilkan jadzr yang benar", () => {
  has("مكتبة", "كتب");
  has("يكتبون", "كتب");
  has("والكتاب", "كتب");
  has("كاتب", "كتب");
  has("مكاتب", "كتب");
  has("استخرج", "خرج");
  has("مدرسة", "درس");
  has("علماء", "علم");
  has("مَكْتُوب", "كتب");
});
test("fi'il mu'tall", () => {
  has("قال", "قول");
  has("دعا", "دعو");
  has("يقولون", "قول");
});
test("kata yang sudah berupa jadzr berada di urutan pertama", () => {
  assert.equal(g("كَتَبَ")[0], "كتب");
});
test("input terlalu pendek atau bukan Arab aman", () => {
  assert.deepEqual(g(""), []);
  assert.deepEqual(g("abc"), []);
  assert.ok(g("كتب").length <= 60);
});

test("peringkat: jadzr yang benar mengungguli tebakan acak", () => {
  const before = (w: string, good: string, bad: string) => {
    const l = g(w);
    assert.ok(l.indexOf(good) >= 0 && l.indexOf(good) < l.indexOf(bad), `${w}: ${good} harus sebelum ${bad}; dapat ${l.join(",")}`);
  };
  before("يكتبون", "كتب", "تبن");
  before("مكتبة", "كتب", "تبه");
  before("استخرج", "خرج", "يخرج");
});
