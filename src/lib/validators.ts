import { z } from "zod";

/** Query pencarian: teks bebas, dibatasi panjangnya. Parameter SQL selalu diikat (bukan digabung ke string). */
export const searchParams = z.object({
  q: z.string().trim().min(1, "Isi kata pencarian").max(100, "Maksimal 100 karakter"),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

export const suggestParams = z.object({
  q: z.string().trim().min(1).max(30),
});

export const rootParam = z.string().min(3).max(16).regex(/^[\u0621-\u064A]+$/);
