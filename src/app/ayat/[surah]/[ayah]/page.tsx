import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCitationsOfVerse } from "@/db/queries";
import { getVerse } from "@/lib/quran";
import { Highlight } from "@/components/reader/Highlight";

type Props = { params: Promise<{ surah: string; ayah: string }> };
const num = (s: string) => (/^\d{1,3}$/.test(s) ? Number(s) : NaN);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const v = getVerse(num(p.surah), num(p.ayah));
  return v ? { title: `QS ${v.surahLatin} ${v.surah}:${v.ayah}` } : {};
}

export default async function AyatPage({ params }: Props) {
  const p = await params;
  const v = getVerse(num(p.surah), num(p.ayah));
  if (!v) notFound();
  const ref = `${v.surah}:${v.ayah}`;
  const cites = await getCitationsOfVerse(ref);
  const nav = "rounded-md border border-line bg-surface px-4 py-2.5 text-sm hover:bg-bg";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-sm text-muted">QS {v.surahLatin} ({v.surah}) · ayat {v.ayah} dari {v.total}</p>
      <h1 className="sr-only">Ayat {ref}</h1>
      <p lang="ar" dir="rtl" className="mt-4 text-4xl leading-loose sm:text-5xl">{v.text}</p>
      {v.translation && (
        <figure className="mt-6 border-s-4 border-accent ps-4">
          <blockquote className="text-lg">{v.translation}</blockquote>
          <figcaption className="mt-1 text-sm text-muted">Terjemah Kementerian Agama RI</figcaption>
        </figure>
      )}

      <section aria-labelledby="h-kutip" className="mt-12">
        <h2 id="h-kutip" className="text-lg font-semibold">Dikutip di Lisan al-&apos;Arab</h2>
        <p className="text-sm text-muted">Deteksi otomatis berdasarkan kecocokan teks, jadi bisa meleset. Periksa konteksnya.</p>
        {cites.length === 0 ? (
          <p className="mt-3 text-muted">Belum ada kutipan yang terdeteksi untuk ayat ini.</p>
        ) : (
          <ol className="mt-3 divide-y divide-line">
            {cites.map((c) => (
              <li key={`${c.order}-${c.position}`} className="py-4">
                <Link href={`/root/${encodeURIComponent(c.rootKey)}#e${c.order}-b${c.position}`} className="block hover:opacity-80">
                  <p lang="ar" dir="rtl" className="text-xl"><Highlight text={c.text.slice(Math.max(0, c.start - 80), c.end + 80)} query={c.text.slice(c.start, c.end)} /></p>
                  <p className="mt-1 text-sm text-muted">jadzr <span lang="ar" className="text-base">{c.rootKey}</span> · jilid {c.volume ?? "?"}, hlm. {c.page ?? "?"}</p>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <nav aria-label="Ayat sebelum dan sesudah" className="mt-10 flex justify-between border-t border-line pt-6">
        {v.ayah > 1 ? <Link href={`/ayat/${v.surah}/${v.ayah - 1}`} className={nav} rel="prev">← Ayat {v.ayah - 1}</Link> : <span />}
        {v.ayah < v.total ? <Link href={`/ayat/${v.surah}/${v.ayah + 1}`} className={nav} rel="next">Ayat {v.ayah + 1} →</Link> : <span />}
      </nav>
    </div>
  );
}
