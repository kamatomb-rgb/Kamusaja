import Link from "next/link";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function Header() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <Link href="/" className="flex items-baseline gap-3 py-2">
          <span lang="ar" className="text-4xl leading-none font-bold">لسان</span>
          <span className="hidden text-sm text-muted sm:inline">Perpustakaan leksikon klasik</span>
        </Link>
        <nav aria-label="Utama" className="flex items-center gap-1">
          <Link href="/catatan" className="rounded-md px-3 py-2.5 text-sm text-muted hover:bg-surface hover:text-ink">
            Catatan
          </Link>
          <Link href="/about/sources" className="rounded-md px-3 py-2.5 text-sm text-muted hover:bg-surface hover:text-ink">
            Sumber
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
