"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { exportNotes, importNotes, removeNote, useNotes } from "@/lib/notes";
import { noteId } from "@/lib/notes-schema";

export default function NotesList() {
  const notes = useNotes();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const items = Object.entries(notes).sort((a, b) => b[1].updated - a[1].updated);

  function download() {
    const url = URL.createObjectURL(new Blob([exportNotes()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `catatan-lisan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 5_000_000) return setMsg({ text: "Berkas terlalu besar (maksimal 5 MB).", error: true });
    const r = importNotes(await f.text());
    setMsg(r.ok ? { text: `${r.count} catatan diimpor.`, error: false } : { text: r.error, error: true });
  }

  const btn = "min-h-11 rounded-md border border-control bg-surface px-4 text-sm hover:bg-bg";
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={btn} onClick={download} disabled={items.length === 0}>Ekspor (JSON)</button>
        <button type="button" className={btn} onClick={() => fileRef.current?.click()}>Impor</button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label="Pilih berkas catatan" onChange={onFile} />
      </div>
      <p role="status" className={`mt-3 text-sm ${msg?.error ? "font-medium" : "text-muted"}`}>{msg?.text}</p>

      {items.length === 0 ? (
        <p className="mt-8 text-muted">Belum ada catatan atau penanda. Gunakan ikon penanda dan catatan di bawah paragraf saat membaca sebuah jadzr.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line">
          {items.map(([id, n]) => (
            <li key={id} className="py-4">
              <Link href={`/root/${encodeURIComponent(n.rootKey)}#${n.anchor}`} className="block hover:opacity-80">
                <p lang="ar" dir="rtl" className="line-clamp-2 text-xl">{n.snippet}</p>
              </Link>
              {n.note && <p className="mt-2 whitespace-pre-wrap rounded-md border border-line bg-surface px-3 py-2 text-sm">{n.note}</p>}
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                <span>jadzr <span lang="ar" className="text-base">{n.rootKey}</span>{n.bookmark && " · ditandai"}</span>
                <button type="button" className="underline underline-offset-4 hover:text-ink" onClick={() => removeNote(noteId(n))}>Hapus</button>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
