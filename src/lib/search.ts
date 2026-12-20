import { normalizeRoot, normalizeText, isPlausibleRoot } from "./arabic/normalize.ts";
import { generateRootCandidates } from "./arabic/root-candidates.ts";
import { findRootsByCandidates, findRootsByNormalized, searchText } from "@/db/queries";

export async function runSearch(q: string, page: number) {
  const hasArabic = /[\u0621-\u064A]/.test(q);
  if (!hasArabic) return { exact: [], candidates: [], text: { results: [], total: 0, capped: false }, hasArabic };

  const rootNorm = normalizeRoot(q);
  const exact = isPlausibleRoot(rootNorm) ? await findRootsByNormalized(rootNorm) : [];
  const exactKeys = new Set(exact.map((r) => r.rootKey));

  const cands = generateRootCandidates(q).filter((c) => c !== rootNorm);
  const candidates = (await findRootsByCandidates(cands)).filter((r) => !exactKeys.has(r.rootKey)).slice(0, 8);

  const norm = normalizeText(q);
  const text = norm.length >= 2 ? await searchText(norm, page) : { results: [], total: 0, capped: false };
  return { exact, candidates, text, hasArabic };
}
