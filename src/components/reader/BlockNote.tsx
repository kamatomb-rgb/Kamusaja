"use client";

import { useState } from "react";
import { saveNote, useNotes } from "@/lib/notes";
import { noteId } from "@/lib/notes-schema";

export default function BlockNote({ rootKey, anchor, snippet }: { rootKey: string; anchor: string; snippet: string }) {
  const notes = useNotes();
  const cur = notes[noteId({ rootKey, anchor })];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState(false);
  const base = { rootKey, anchor, snippet: snippet.slice(0, 200) };

  const btn = "inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink";
  return (
    <div lang="id" dir="ltr" className="font-sans text-base">
      <div className="flex items-center gap-1">
        <button type="button" className={btn} aria-pressed={!!cur?.bookmark} aria-label="Tandai paragraf ini"
          onClick={() => setFailed(!saveNote({ ...base, note: cur?.note ?? "", bookmark: !cur?.bookmark }))}>
          <svg viewBox="0 0 24 24" className="size-5" fill={cur?.bookmark ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
        </button>
        <button type="button" className={btn} aria-expanded={editing} aria-label={cur?.note ? "Ubah catatan" : "Tambah catatan"}
          onClick={() => { setDraft(cur?.note ?? ""); setEditing((v) => !v); }}>
          <svg viewBox="0 0 24 24" className="size-5" fill={cur?.note ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16v12H9l-5 4z" /></svg>
        </button>
      </div>

      {cur?.note && !editing && (
        <p className="mt-1 max-w-prose whitespace-pre-wrap rounded-md border border-line bg-surface px-3 py-2 text-sm">{cur.note}</p>
      )}

      {editing && (
        <div className="mt-2 max-w-prose">
          <label htmlFor={`n-${anchor}`} className="sr-only">Catatan pribadi</label>
          <textarea id={`n-${anchor}`} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={5000} rows={3} dir="auto"
            className="w-full rounded-md border border-control bg-surface p-3 text-base" />
          <div className="mt-2 flex gap-2">
            <button type="button" className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-accent-ink"
              onClick={() => { setFailed(!saveNote({ ...base, note: draft, bookmark: cur?.bookmark ?? false })); setEditing(false); }}>Simpan</button>
            <button type="button" className="min-h-10 rounded-md border border-control px-4 text-sm" onClick={() => setEditing(false)}>Batal</button>
          </div>
        </div>
      )}
      {failed && <p role="alert" className="mt-1 text-sm">Penyimpanan peramban penuh atau diblokir, catatan tidak tersimpan permanen.</p>}
    </div>
  );
}
