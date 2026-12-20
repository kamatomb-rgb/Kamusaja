"use client";

const ROWS = [
  ["ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح", "ج", "د"],
  ["ش", "س", "ي", "ب", "ل", "ا", "ت", "ن", "م", "ك", "ط", "ذ"],
  ["ئ", "ء", "ؤ", "ر", "ى", "ة", "و", "ز", "ظ", "أ", "إ", "آ"],
];

/** Keyboard layar untuk huruf Arab. Harakat tidak disediakan karena pencarian mengabaikannya. */
export default function ArabicKeyboard({ id, onInsert, onBackspace }: { id: string; onInsert: (c: string) => void; onBackspace: () => void }) {
  const key = "min-h-11 rounded-md border border-control bg-surface text-2xl hover:bg-bg";
  return (
    <div id={id} role="group" aria-label="Keyboard Arab" className="mt-3 rounded-md border border-control bg-bg p-2">
      {ROWS.map((row, i) => (
        <div key={i} className="mb-1 grid grid-cols-6 gap-1 sm:grid-cols-12" dir="rtl">
          {row.map((c) => (
            <button key={c} type="button" lang="ar" className={key} onClick={() => onInsert(c)}>{c}</button>
          ))}
        </div>
      ))}
      <div className="grid grid-cols-[1fr_auto] gap-1">
        <button type="button" className="min-h-11 rounded-md border border-control bg-surface text-sm hover:bg-bg" onClick={() => onInsert(" ")}>Spasi</button>
        <button type="button" className="min-h-11 rounded-md border border-control bg-surface px-5 text-sm hover:bg-bg" onClick={onBackspace}>Hapus</button>
      </div>
    </div>
  );
}
