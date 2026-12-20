import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-muted sm:px-6">
        <p>
          Teks kamus ditampilkan dengan keterangan edisi dan halaman sumbernya.{" "}
          <Link href="/about/sources" className="underline underline-offset-4 hover:text-ink">
            Lihat sumber dan lisensi
          </Link>
          .
        </p>
      </div>
    </footer>
  );
}
