import type { MetadataRoute } from "next";

// Teks kamus berhak cipta edisi dan situs ini pribadi: larang semua mesin pencari.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
