import { test } from "node:test";
import assert from "node:assert/strict";
import { notesFileSchema } from "../src/lib/notes-schema.ts";

const ok = { rootKey: "كتب", anchor: "e698-b3", snippet: "x", note: "catatan", bookmark: true, updated: 1 };

test("berkas impor valid diterima", () => {
  assert.equal(notesFileSchema.safeParse({ version: 1, notes: { "كتب:e698-b3": ok } }).success, true);
});
test("berkas impor berbahaya atau salah bentuk ditolak", () => {
  assert.equal(notesFileSchema.safeParse({ version: 2, notes: {} }).success, false);
  assert.equal(notesFileSchema.safeParse({ version: 1, notes: { a: { ...ok, anchor: "<script>" } } }).success, false);
  assert.equal(notesFileSchema.safeParse({ version: 1, notes: { a: { ...ok, note: "x".repeat(6000) } } }).success, false);
  assert.equal(notesFileSchema.safeParse({ version: 1, notes: { a: { ...ok, rootKey: "abc" } } }).success, false);
  assert.equal(notesFileSchema.safeParse("bukan objek").success, false);
});
