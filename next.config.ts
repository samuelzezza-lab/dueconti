import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Origin-Agent-Cluster", value: "?1" },
  { key: "Content-Security-Policy-Report-Only", value: "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' https:; img-src 'self' data: blob: https:; font-src 'self' data: https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; connect-src 'self' https: wss:; frame-src 'self' https:" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  async redirects() {
    const legacy = ["admin","app","area-utente","attese","azioni","categorie","controlli","esportazioni","operatori","piani","piattaforma","prepara-demo","quiz-universitari","radar","registro-ai","selezioni","settori","sicurezza","ticket","console","security"];
    return [
      ...legacy.map((path) => ({ source: "/" + path + "/:path*", destination: "/", permanent: false })),
      { source: "/confronto/:path*", destination: "/#spesa", permanent: false },
      { source: "/prezzi/:path*", destination: "/#monitor", permanent: false },
      { source: "/metodo/:path*", destination: "/fonti", permanent: false },
      { source: "/guida/:path*", destination: "/chi-siamo", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/patient/qr/:path*", headers: [
        { key: "Cache-Control", value: "no-store, max-age=0" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
      ] },
      { source: "/api/:path*", headers: [
        { key: "Cache-Control", value: "no-store, max-age=0" },
        { key: "Pragma", value: "no-cache" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ] },
    ];
  },
};

export default nextConfig;
