import Link from "next/link";
import type { BlockRow, EntryRow } from "@/db/queries";
import { buildGroups } from "@/lib/arabic/segments.ts";
import BlockNote from "./BlockNote";

export default function EntryReader({ rootKey, entry, blocks, query }: { rootKey: string; entry: EntryRow; blocks: BlockRow[]; query?: string }) {
  // Tandai blok yang halamannya berbeda dari blok sebelumnya (untuk label jilid/halaman).
  const pageStarts = new Set<number>();
  let lastPage: number | null = null;
  for (const b of blocks) {
    if (b.page != null && b.page !== lastPage) { pageStarts.add(b.position); lastPage = b.page; }
  }

  return (
    <article aria-label={`Uraian dari ${entry.dictNameId ?? entry.dictNameAr}`} className="reader" lang="ar" dir="rtl">
      {blocks.map((b) => {
        const id = `e${entry.order}-b${b.position}`;
        const groups = buildGroups(b.text, query, b.quotes);
        return (
          <div key={b.position}>
            {pageStarts.has(b.position) && (
              <p lang="id" dir="ltr" className="my-4 border-t border-line pt-2 text-start font-sans text-sm text-muted">
                Jilid {entry.volume ?? "?"} · Halaman {b.page}
              </p>
            )}
            <p id={id} className={`group relative scroll-mt-20 ${b.blockType === "syair" ? "my-3 text-center" : "my-2 text-pretty"}`}>
              {groups.map((g, i) => {
                const inner = g.pieces.map((p, j) => (p.match ? <mark key={j}>{p.text}</mark> : <span key={j}>{p.text}</span>));
                if (!g.quote) return <span key={i}>{inner}</span>;
                return (
                  <span key={i} className="quran">
                    {inner}
                    {g.quote.refs.map((ref) => {
                      const [s, a] = ref.split(":");
                      return (
                        <Link key={ref} href={`/ayat/${s}/${a}`} lang="id" dir="ltr" className="quran-ref"
                          aria-label={`Kemungkinan ayat Al-Qur'an, surah ${s} ayat ${a}`}>
                          QS {ref}
                        </Link>
                      );
                    })}
                  </span>
                );
              })}{" "}
              <a href={`#${id}`} aria-label="Tautan ke paragraf ini" lang="id" dir="ltr"
                className="font-sans text-sm text-muted opacity-0 group-hover:opacity-100 focus:opacity-100">¶</a>
            </p>
            <BlockNote rootKey={rootKey} anchor={id} snippet={b.text.replace(/\s+/g, " ").slice(0, 120)} />
          </div>
        );
      })}
    </article>
  );
}
