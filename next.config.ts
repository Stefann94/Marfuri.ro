import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  output: "standalone",
  // 90: pozele din bannere (pe toată lățimea ecranului) trebuie să rămână clare
  images: {
    qualities: [75, 90],
    // trepte și pentru ecranele de PC obișnuite (1366, 1440, 1600, 2560), ca să nu primească varianta următoare, mult mai mare
    deviceSizes: [640, 750, 828, 1080, 1200, 1366, 1440, 1600, 1920, 2048, 2560, 3840],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
