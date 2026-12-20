"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
      <h1 className="text-2xl font-semibold">Terjadi kesalahan</h1>
      <p className="mt-3 text-muted">Halaman tidak dapat ditampilkan. Pastikan database berjalan, lalu coba lagi.</p>
      <button type="button" onClick={reset} className="mt-6 min-h-11 rounded-md bg-accent px-6 font-medium text-accent-ink">Coba lagi</button>
    </div>
  );
}
