"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ArabicKeyboard from "./ArabicKeyboard";

/** Form GET biasa (jalan tanpa JS) + autocomplete jadzr sebagai combobox ARIA. */
export default function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(defaultValue);
  const [items, setItems] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const abort = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [kb, setKb] = useState(false);
  const kbId = useId();

  const q = value.trim();
  const eligible = /[\u0621-\u064A]/.test(q) && q.length >= 2;

  useEffect(() => {
    if (!eligible) return;
    const t = setTimeout(async () => {
      abort.current?.abort();
      abort.current = new AbortController();
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: abort.current.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { items: string[] };
        setItems(data.items);
        setActive(-1);
      } catch { /* dibatalkan atau jaringan gagal: abaikan, form biasa tetap berfungsi */ }
    }, 150);
    return () => clearTimeout(t);
  }, [q, eligible]);

  const shown = eligible ? items : [];

  function edit(insert: string | null) {
    const el = inputRef.current;
    const s = el?.selectionStart ?? value.length;
    const e = el?.selectionEnd ?? value.length;
    let next: string, caret: number;
    if (insert !== null) { next = (value.slice(0, s) + insert + value.slice(e)).slice(0, 100); caret = Math.min(s + insert.length, next.length); }
    else if (s !== e) { next = value.slice(0, s) + value.slice(e); caret = s; }
    else { next = value.slice(0, Math.max(0, s - 1)) + value.slice(e); caret = Math.max(0, s - 1); }
    setValue(next);
    setOpen(true);
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(caret, caret); });
  }

  const go = (rootKey: string) => { setOpen(false); router.push(`/root/${encodeURIComponent(rootKey)}`); };

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && shown.length) { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % shown.length); }
    else if (e.key === "ArrowUp" && shown.length) { e.preventDefault(); setActive((a) => (a <= 0 ? shown.length - 1 : a - 1)); }
    else if (e.key === "Escape") setOpen(false);
    else if (e.key === "Enter" && open && active >= 0) { e.preventDefault(); go(shown[active]); }
  }

  const expanded = open && shown.length > 0;
  return (
    <form action="/search" method="get" role="search" className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap">
      <div className="relative flex-1">
        <label htmlFor="q" className="sr-only">Cari jadzr atau kata</label>
        <input
          ref={inputRef} id="q" name="q" type="search" dir="auto" required maxLength={100} autoComplete="off" enterKeyHint="search"
          role="combobox" aria-expanded={expanded} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          value={value} onChange={(e) => { setValue(e.target.value); setOpen(true); }}
          onKeyDown={onKeyDown} onBlur={() => setOpen(false)} onFocus={() => setOpen(true)}
          placeholder="Ketik jadzr atau kata, mis. كتب"
          className="min-h-12 w-full rounded-md border border-control bg-surface px-4 text-lg placeholder:text-muted"
        />
        <ul id={listId} role="listbox" aria-label="Saran jadzr" hidden={!expanded}
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-md border border-line bg-surface shadow-lg">
          {shown.map((it, i) => (
            <li key={it} id={`${listId}-${i}`} role="option" aria-selected={i === active} lang="ar" dir="rtl"
              onMouseDown={(e) => { e.preventDefault(); go(it); }}
              className={`cursor-pointer px-4 py-1 text-2xl ${i === active ? "bg-accent text-accent-ink" : "hover:bg-bg"}`}>
              {it}
            </li>
          ))}
        </ul>
        <p className="sr-only" role="status" aria-live="polite">{expanded ? `${shown.length} saran tersedia` : ""}</p>
      </div>
      <div className="flex gap-3">
        <button type="button" aria-expanded={kb} aria-controls={kbId} onClick={() => setKb((v) => !v)}
          className="min-h-12 rounded-md border border-control bg-surface px-4 text-sm hover:bg-bg">Keyboard Arab</button>
        <button type="submit" className="min-h-12 flex-1 rounded-md bg-accent px-6 font-medium text-accent-ink hover:opacity-90 sm:flex-none">Cari</button>
      </div>
      {kb && <div className="sm:basis-full"><ArabicKeyboard id={kbId} onInsert={(c) => edit(c)} onBackspace={() => edit(null)} /></div>}
    </form>
  );
}
