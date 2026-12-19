import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Origin-Agent-Cluster", value: "?1" },
  { key: "Content-Security-Policy-Report-Only", value: "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' https:; img-src 'self' data: blob: https:; font-src 'self' data: https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; connect-src 'self' https: wss:; frame-src 'self' https:" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  async redirects() {
    // The repository previously hosted unrelated multi-sector and consumer
    // products. Keep their old URLs from exposing stale pages in Sanità360.
    // The only public routes intentionally retained are the workspace, legal
    // information pages, and the retired patient QR entry point, which returns HTTP 410.
    const legacy = [
      "admin", "app", "area-utente", "attese", "aziende", "azioni",
      "categorie", "chi-siamo", "cittadino", "confronto", "controlli",
      "esportazioni", "fonti", "guida", "guide", "metodo", "operatori",
      "paziente", "piani", "piattaforma", "prepara-demo", "prezzi",
      "professionisti", "quiz-universitari", "radar", "registro-ai",
      "selezioni", "settori", "sicurezza", "ticket", "console", "security",
    ];
    return legacy.map((path) => ({
      source: "/" + path + "/:path*",
      destination: "/",
      permanent: false,
    }));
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
