import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeArabic, normalizeRoot, isPlausibleRoot, rootKey, normalizeText } from "../src/lib/arabic/normalize.ts";

test("membuang harakat", () => {
  assert.equal(normalizeArabic("كَتَبَ"), "كتب");
  assert.equal(normalizeArabic("مُحَمَّد"), "محمد");
});
test("menyamakan varian alif, ya, ta marbuthah", () => {
  assert.equal(normalizeArabic("أَحْمَد"), normalizeArabic("احمد"));
  assert.equal(normalizeArabic("إِسْلَام"), "اسلام");
  assert.equal(normalizeArabic("مَدْرَسَة"), "مدرسه");
  assert.equal(normalizeArabic("مَعْنَى"), "معني");
});
test("membuang tatwil dan merapikan spasi", () => {
  assert.equal(normalizeArabic("كـــتاب   جميل"), "كتاب جميل");
});
test("mengubah angka Arab-Indic", () => {
  assert.equal(normalizeArabic("٣٩٩"), "399");
});
test("normalizeRoot menerima pemisah dan harakat", () => {
  assert.equal(normalizeRoot("ك-ت-ب"), "كتب");
  assert.equal(normalizeRoot("ك ت ب"), "كتب");
  assert.equal(normalizeRoot("كَتَبَ"), "كتب");
});
test("isPlausibleRoot", () => {
  assert.equal(isPlausibleRoot("كتب"), true);
  assert.equal(isPlausibleRoot("كت"), false);
  assert.equal(isPlausibleRoot("كتابتهم"), false);
});
test("input kosong aman", () => {
  assert.equal(normalizeArabic(""), "");
  assert.equal(normalizeRoot("abc"), "");
});

test("rootKey mempertahankan hamza sehingga jadzr berbeda tidak bertabrakan", () => {
  assert.notEqual(rootKey("بدأ"), rootKey("بدا"));
  assert.equal(rootKey("بَدَأَ"), "بدأ");
  assert.equal(normalizeRoot("بدأ"), normalizeRoot("بدا")); // untuk pencarian keduanya sengaja sama
});

test("normalizeText mengabaikan tanda baca agar frasa cocok", () => {
  assert.equal(normalizeText("الكِتَابُ: مَعْرُوفٌ، والجمع «كُتُبٌ»؛"), "الكتاب معروف والجمع كتب");
  assert.equal(normalizeText("الكتاب: معروف"), normalizeText("الكتاب معروف"));
});
