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
  images: { qualities: [75, 90] },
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
