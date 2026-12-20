import type { Metadata } from "next";
import { getDictionaries } from "@/db/queries";

export const metadata: Metadata = { title: "Sumber dan lisensi" };
export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  let dicts: Awaited<ReturnType<typeof getDictionaries>> = [];
  try { dicts = await getDictionaries(); } catch { /* database belum siap: tampilkan bagian statis saja */ }

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Sumber dan lisensi</h1>
      <p className="mt-4 text-muted">Situs ini disiapkan untuk pemakaian pribadi. Teks kamus tidak untuk dipublikasikan ulang.</p>

      <h2 className="mt-10 text-xl font-semibold">Kamus</h2>
      {dicts.length === 0 && <p className="mt-3 text-muted">Belum ada kamus yang dimuat.</p>}
      {dicts.map((d) => (
        <section key={d.slug} className="mt-4 rounded-md border border-line bg-surface p-4">
          <h3 lang="ar" dir="rtl" className="text-2xl font-bold">{d.nameAr}</h3>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">Pengarang</dt><dd lang="ar">{d.author}{d.deathYearH ? ` (w. ${d.deathYearH} H)` : ""}</dd>
            <dt className="text-muted">Edisi</dt><dd lang="ar">{d.publisher}, {d.edition}</dd>
            <dt className="text-muted">Entri</dt><dd>{d.entries.toLocaleString("id-ID")} jadzr</dd>
            <dt className="text-muted">Lisensi</dt><dd>{d.license}</dd>
            {d.sourceUrl && (<><dt className="text-muted">Sumber</dt><dd className="break-words">{d.sourceUrl}</dd></>)}
          </dl>
        </section>
      ))}

      <h2 className="mt-10 text-xl font-semibold">Al-Qur&apos;an</h2>
      <p className="mt-3 text-muted">
        Teks Utsmani dan terjemah Indonesia (Kementerian Agama RI) berasal dari paket <code>quran-json</code> (Risan Bagja Pradana),
        bersumber dari The Noble Qur&apos;an Encyclopedia, berlisensi Creative Commons Attribution-ShareAlike 4.0.
        Penanda kutipan ayat di dalam uraian dibuat otomatis dan bisa keliru.
      </p>
    </article>
  );
}
