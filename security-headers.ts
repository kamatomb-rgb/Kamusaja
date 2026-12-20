// Impor ke next.config.ts bawaan generator (jangan menimpanya, karena di situ ada konfigurasi Tailwind):
//   import { securityHeaders } from "./security-headers";
//   const nextConfig: NextConfig = { ...isiBawaan, poweredByHeader: false,
//     async headers() { return [{ source: "/:path*", headers: securityHeaders }]; } };
const dev = process.env.NODE_ENV !== "production";

// script-src memakai 'unsafe-inline' karena skrip tema dan skrip hidrasi Next.js bersifat inline.
// Pengetatan lanjutan (nonce per permintaan lewat proxy.ts) membuat semua halaman dirender dinamis; lihat README.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];
