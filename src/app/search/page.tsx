import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import SearchBox from "@/components/search/SearchBox";
import { Snippet } from "@/components/reader/Highlight";
import { searchParams as schema } from "@/lib/validators";
import { runSearch } from "@/lib/search";
import type { RootHit } from "@/db/queries";

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export const metadata: Metadata = { title: "Hasil pencarian", robots: { index: false } };

function RootList({ roots }: { roots: RootHit[] }) {
  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {roots.map((r) => (
        <li key={r.rootKey}>
          <Link href={`/root/${encodeURIComponent(r.rootKey)}`} className="flex items-baseline justify-between gap-3 rounded-md border border-line bg-surface px-4 py-2 hover:border-accent">
            <span lang="ar" dir="rtl" className="text-3xl font-bold">{r.rootKey}</span>
            <span className="text-xs text-muted">jilid {r.volume ?? "?"}, hlm. {r.pageStart ?? "?"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function SearchPage({ searchParams }: Props) {
  const raw = await searchParams;
  const parsed = schema.safeParse({ q: raw.q ?? "", page: raw.page ?? undefined });

  if (!parsed.success) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <SearchBox />
        <p role="alert" className="mt-6 text-muted">{parsed.error.issues[0]?.message}</p>
      </div>
    );
  }
  const { q, page } = parsed.data;
  const rl = rateLimit(`${clientKey(await headers())}:page`, 60);
  if (!rl.ok) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p role="alert" className="text-muted">Terlalu banyak pencarian. Coba lagi dalam {rl.retryAfter} detik.</p>
      </div>
    );
  }
  const r = await runSearch(q, page);
  const pages = Math.ceil(r.text.total / 20);
  const href = (p: number) => `/search?q=${encodeURIComponent(q)}&page=${p}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <SearchBox defaultValue={q} />

      {!r.hasArabic && <p className="mt-8 text-muted">Ketik dengan huruf Arab. Kamus ini ekabahasa Arab, jadi pencarian memakai jadzr atau kata Arab.</p>}

      {r.exact.length > 0 && (
        <section aria-labelledby="h-jadzr" className="mt-8">
          <h2 id="h-jadzr" className="text-lg font-semibold">Jadzr</h2>
          <RootList roots={r.exact} />
        </section>
      )}

      {r.candidates.length > 0 && (
        <section aria-labelledby="h-kandidat" className="mt-8">
          <h2 id="h-kandidat" className="text-lg font-semibold">Kemungkinan jadzr dari kata ini</h2>
          <p className="text-sm text-muted">Ini tebakan berdasarkan pola kata, bukan hasil pasti. Periksa uraiannya.</p>
          <RootList roots={r.candidates} />
        </section>
      )}

      {r.hasArabic && (
        <section aria-labelledby="h-teks" className="mt-10">
          <h2 id="h-teks" className="text-lg font-semibold">
            Di dalam uraian {r.text.total > 0 && <span className="font-normal text-muted">({r.text.capped ? "lebih dari 1.000" : r.text.total} paragraf)</span>}
          </h2>
          {r.text.results.length === 0 ? (
            <p className="mt-3 text-muted">Tidak ada paragraf yang memuat “{q}”.</p>
          ) : (
            <ol className="mt-3 divide-y divide-line">
              {r.text.results.map((h) => (
                <li key={`${h.order}-${h.position}`} className="py-4">
                  <Link href={`/root/${encodeURIComponent(h.rootKey)}?q=${encodeURIComponent(q)}#e${h.order}-b${h.position}`} className="block hover:opacity-80">
                    <p lang="ar" dir="rtl" className="text-xl"><Snippet text={h.text} query={q} /></p>
                    <p className="mt-1 text-sm text-muted">
                      jadzr <span lang="ar" className="text-base">{h.rootKey}</span> · jilid {h.volume ?? "?"}, hlm. {h.page ?? "?"}
                    </p>
                  </Link>
                </li>
              ))}
            </ol>
          )}
          {pages > 1 && (
            <nav aria-label="Halaman hasil" className="mt-6 flex items-center justify-between text-sm">
              {page > 1 ? <Link href={href(page - 1)} className="underline underline-offset-4" rel="prev">← Sebelumnya</Link> : <span />}
              <span className="text-muted">Halaman {page} dari {pages}</span>
              {page < pages ? <Link href={href(page + 1)} className="underline underline-offset-4" rel="next">Berikutnya →</Link> : <span />}
            </nav>
          )}
        </section>
      )}
    </div>
  );
}
