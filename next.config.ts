import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// pozele în toate mărimile se fac înainte de construire
if (!existsSync("public/poze") && process.env.NODE_ENV === "production" && process.argv.includes("build")) throw new Error("Lipsesc pozele: rulează „npm run build”, nu „next build”.");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // microfonul doar pentru site-ul nostru: asistentul ascultă comenzile vorbite (fără el, browserul îl blochează)
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(self)" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  output: "standalone",
  experimental: {
    // o pagină pregătită la hover (vezi PregatireHover.tsx) e folosită cel mult 30 s, apoi se cere din nou;
    // paginile cerute la clic rămân necache-uite (dynamic: 0, implicit)
    staleTimes: { static: 30 },
  },
  // pozele vin gata făcute din public/poze (scripts/poze.mjs), nu se prelucrează la cerere
  images: {
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.ts",
    // trepte și pentru ecranele de PC obișnuite (1366, 1440, 1600, 2560), ca să nu primească varianta următoare, mult mai mare
    deviceSizes: [640, 750, 828, 1080, 1200, 1366, 1440, 1600, 1920, 2048, 2560, 3840],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // numele pozei conține amprenta ei, deci nu se schimbă niciodată
      { source: "/poze/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  // adresele vechi duc la cele noi (filtrele din ?... rămân)
  async redirects() {
    return [
      { source: "/am-camion-liber", destination: "/marfuri", permanent: true },
      { source: "/am-marfa", destination: "/camioane", permanent: true },
      { source: "/cauta-camion", destination: "/publica/marfa", permanent: true },
      { source: "/cauta-marfa", destination: "/publica/camion", permanent: true },
      { source: "/marfa", destination: "/marfuri", permanent: true },
      { source: "/marfa/:id", destination: "/marfuri/:id", permanent: true },
    ];
  },
};

export default nextConfig;
