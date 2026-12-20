import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRoot } from "@/db/queries";
import { rootParam } from "@/lib/validators";
import EntryReader from "@/components/reader/EntryReader";
import ReaderControls from "@/components/reader/ReaderControls";
import SearchBox from "@/components/search/SearchBox";

type Props = { params: Promise<{ key: string }>; searchParams: Promise<{ q?: string }> };

function decodeKey(raw: string): string | null {
  try {
    const parsed = rootParam.safeParse(decodeURIComponent(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const key = decodeKey((await params).key);
  return key ? { title: `جذر ${key}`, description: `Uraian jadzr ${key} dalam Lisan al-'Arab.` } : {};
}

export default async function RootPage({ params, searchParams }: Props) {
  const key = decodeKey((await params).key);
  if (!key) notFound();
  const data = await getRoot(key);
  if (!data) notFound();
  const sp = await searchParams;
  const query = typeof sp.q === "string" && sp.q.length <= 100 ? sp.q : undefined;
  const nav = "rounded-md border border-line bg-surface px-4 py-2.5 text-sm hover:bg-bg";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-8"><SearchBox /></div>

      <header className="border-b border-line pb-6">
        <h1 lang="ar" dir="rtl" className="text-6xl leading-tight font-bold">{key}</h1>
        {data.entries.map((e) => (
          <p key={e.id} className="mt-2 text-sm text-muted">
            {e.dictNameId ?? e.dictNameAr} · {e.author} · jilid {e.volume ?? "?"}, hlm. {e.pageStart ?? "?"}–{e.pageEnd ?? "?"}
            {e.bab && <> · bab <span lang="ar">{e.bab}</span></>}{e.fasl && <> · <span lang="ar">{e.fasl}</span></>}
          </p>
        ))}
        <p className="mt-1 text-xs text-muted">{data.entries[0].publisher}, {data.entries[0].edition}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <ReaderControls />
          {query && <Link href={`/root/${encodeURIComponent(key)}`} className="text-sm underline underline-offset-4">Hapus sorotan “{query}”</Link>}
        </div>
      </header>

      <div className="py-6">
        {data.entries.map((e) => (
          <EntryReader key={e.id} rootKey={key} entry={e} blocks={data.blocks.filter((b) => b.entryId === e.id)} query={query} />
        ))}
      </div>

      <nav aria-label="Jadzr sebelum dan sesudah" className="flex justify-between gap-3 border-t border-line pt-6">
        {data.prev ? <Link href={`/root/${encodeURIComponent(data.prev)}`} className={nav} rel="prev">← <span lang="ar" className="text-lg">{data.prev}</span></Link> : <span />}
        {data.next ? <Link href={`/root/${encodeURIComponent(data.next)}`} className={nav} rel="next"><span lang="ar" className="text-lg">{data.next}</span> →</Link> : <span />}
      </nav>
    </div>
  );
}
