import type { Metadata } from "next";
import NotesList from "@/components/notes/NotesList";

export const metadata: Metadata = { title: "Catatan dan penanda" };

export default function NotesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Catatan dan penanda</h1>
      <p className="mt-3 mb-6 text-muted">Tersimpan hanya di peramban ini. Ekspor secara berkala bila ingin memindahkan atau mencadangkannya.</p>
      <NotesList />
    </div>
  );
}
