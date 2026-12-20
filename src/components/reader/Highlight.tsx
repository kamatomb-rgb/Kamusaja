import { highlightSegments, snippet, type Segment } from "@/lib/arabic/highlight.ts";

/** Dirender sebagai elemen React biasa (di-escape otomatis); tidak memakai dangerouslySetInnerHTML. */
function Segments({ segs }: { segs: Segment[] }) {
  return <>{segs.map((s, i) => (s.match ? <mark key={i}>{s.text}</mark> : <span key={i}>{s.text}</span>))}</>;
}

export function Highlight({ text, query }: { text: string; query?: string }) {
  return <Segments segs={query ? highlightSegments(text, query) : [{ text, match: false }]} />;
}

export function Snippet({ text, query }: { text: string; query: string }) {
  return <Segments segs={snippet(text, query)} />;
}
