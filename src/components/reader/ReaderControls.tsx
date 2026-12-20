"use client";

import { useEffect, useSyncExternalStore } from "react";

const MIN = 1.1, MAX = 2.4, STEP = 0.15, DEFAULT = 1.4;

// Penyimpanan kecil di luar React: nilai aktif + localStorage + pendengar.
let current: number | null = null;
const listeners = new Set<() => void>();

function read(): number {
  if (current !== null) return current;
  try {
    const saved = Number(localStorage.getItem("reader-size"));
    if (saved >= MIN && saved <= MAX) return saved;
  } catch { /* penyimpanan diblokir */ }
  return DEFAULT;
}
function write(v: number) {
  current = v;
  try { localStorage.setItem("reader-size", String(v)); } catch { /* abaikan */ }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

export default function ReaderControls() {
  const size = useSyncExternalStore(subscribe, read, () => DEFAULT);

  useEffect(() => {
    document.documentElement.style.setProperty("--reader-size", `${size}rem`);
  }, [size]);

  const btn = "inline-flex size-11 items-center justify-center rounded-md border border-control bg-surface text-lg hover:bg-bg disabled:opacity-40";
  return (
    <div role="group" aria-label="Ukuran teks Arab" className="flex items-center gap-2">
      <button type="button" className={btn} aria-label="Perkecil teks" disabled={size <= MIN} onClick={() => write(Math.max(MIN, +(size - STEP).toFixed(2)))}>A−</button>
      <button type="button" className={btn} aria-label="Perbesar teks" disabled={size >= MAX} onClick={() => write(Math.min(MAX, +(size + STEP).toFixed(2)))}>A+</button>
    </div>
  );
}
