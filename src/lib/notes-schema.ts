import { z } from "zod";

export const noteSchema = z.object({
  rootKey: z.string().regex(/^[\u0621-\u064A]{3,16}$/),
  anchor: z.string().regex(/^e\d{1,6}-b\d{1,6}$/),
  snippet: z.string().max(200),
  note: z.string().max(5000),
  bookmark: z.boolean(),
  updated: z.number().int().nonnegative(),
});
export type Note = z.infer<typeof noteSchema>;

/** Format berkas ekspor/impor dan isi localStorage. */
export const notesFileSchema = z.object({
  version: z.literal(1),
  notes: z.record(z.string().max(48), noteSchema).refine((r) => Object.keys(r).length <= 20000, "Terlalu banyak catatan"),
});
export const noteId = (n: Pick<Note, "rootKey" | "anchor">) => `${n.rootKey}:${n.anchor}`;
