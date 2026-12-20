"use client";

import { useSyncExternalStore } from "react";
import { noteId, notesFileSchema, type Note } from "./notes-schema";

/** Catatan dan penanda disimpan lokal di peramban (localStorage); tidak ada yang dikirim ke server. */
const KEY = "lexicon-notes-v1";
const EMPTY: Record<string, Note> = {};
let cache: Record<string, Note> | null = null;
const listeners = new Set<() => void>();

function load(): Record<string, Note> {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? notesFileSchema.safeParse(JSON.parse(raw)) : null;
    cache = parsed?.success ? parsed.data.notes : {};
  } catch { cache = {}; }
  return cache;
}
function commit(next: Record<string, Note>): boolean {
  cache = next;
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, notes: next })); } catch { ok = false; }
  listeners.forEach((l) => l());
  return ok;
}
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

export const useNotes = () => useSyncExternalStore(subscribe, load, () => EMPTY);

export function saveNote(n: Omit<Note, "updated">): boolean {
  const next = { ...load() };
  const id = noteId(n);
  if (!n.note.trim() && !n.bookmark) delete next[id];
  else next[id] = { ...n, note: n.note.trim(), updated: Date.now() };
  return commit(next);
}
export function removeNote(id: string) {
  const next = { ...load() };
  delete next[id];
  commit(next);
}
export function exportNotes(): string {
  return JSON.stringify({ version: 1, notes: load() }, null, 2);
}
/** Menggabungkan berkas impor (yang baru menang). Mengembalikan jumlah catatan atau pesan galat. */
export function importNotes(json: string): { ok: true; count: number } | { ok: false; error: string } {
  let data: unknown;
  try { data = JSON.parse(json); } catch { return { ok: false, error: "Berkas bukan JSON yang valid." }; }
  const parsed = notesFileSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: "Format berkas tidak dikenali atau isinya tidak valid." };
  const merged = { ...load() };
  for (const [id, n] of Object.entries(parsed.data.notes)) if (!merged[id] || merged[id].updated < n.updated) merged[id] = n;
  commit(merged);
  return { ok: true, count: Object.keys(parsed.data.notes).length };
}
