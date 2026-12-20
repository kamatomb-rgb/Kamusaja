import Link from "next/link";
import SearchBox from "@/components/search/SearchBox";

const examples = ["كتب", "علم", "قول", "مدد"];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
      <section aria-labelledby="judul" className="grid gap-10 md:grid-cols-[1fr_auto] md:items-center md:gap-16">
        <div className="max-w-xl">
          <h1 id="judul" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Cari satu jadzr, baca seluruh uraiannya.
          </h1>
          <p className="mt-4 text-lg text-muted">
            Kamus Arab klasik disusun menurut akar kata. Ketik jadzr atau kata turunannya, lalu baca penjelasan
            para ulama bahasa lengkap dengan rujukan halaman.
          </p>
          <div className="mt-8">
            <SearchBox />
          </div>
          <p className="mt-4 text-sm text-muted">
            Contoh:{" "}
            {examples.map((w, i) => (
              <span key={w}>
                {i > 0 && " "}
                <Link
                  href={`/search?q=${encodeURIComponent(w)}`}
                  lang="ar"
                  className="rounded px-1.5 text-xl text-accent underline underline-offset-4"
                >
                  {w}
                </Link>
              </span>
            ))}
          </p>
        </div>

        <figure className="text-center md:text-end">
          <p lang="ar" dir="rtl" className="text-8xl leading-none font-bold sm:text-9xl">
            ك ت ب
          </p>
          <figcaption className="mt-4 text-sm text-muted">
            Satu jadzr, tiga huruf: asal dari <span lang="ar">كَتَبَ</span>, <span lang="ar">كِتَاب</span>, <span lang="ar">مَكْتَب</span>.
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="cara" className="mt-20 border-t border-line pt-10">
        <h2 id="cara" className="text-xl font-semibold">Cara mencari</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-3">
          <div>
            <dt className="font-medium">Ketik jadzr</dt>
            <dd className="mt-1 text-muted">Tulis tiga atau empat huruf akar, dengan atau tanpa harakat.</dd>
          </div>
          <div>
            <dt className="font-medium">Ketik kata turunan</dt>
            <dd className="mt-1 text-muted">Kami tampilkan kandidat jadzr, lalu Anda pilih yang sesuai.</dd>
          </div>
          <div>
            <dt className="font-medium">Cari di dalam uraian</dt>
            <dd className="mt-1 text-muted">Temukan kutipan ayat, hadis, atau syair yang memuat kata tertentu.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
