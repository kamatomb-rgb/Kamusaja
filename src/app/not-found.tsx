import Link from "next/link";
import SearchBox from "@/components/search/SearchBox";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-3 mb-8 text-muted">Jadzr atau ayat yang dicari tidak ada. Coba cari lagi, atau <Link href="/" className="underline underline-offset-4">kembali ke beranda</Link>.</p>
      <SearchBox />
    </div>
  );
}
