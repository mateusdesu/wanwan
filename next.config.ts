import type { NextConfig } from "next";

// Cabeçalhos de segurança básicos. Sem CSP completa de propósito (quebraria o PWA e os estilos do Next);
// só `frame-ancestors`, que impede o app de ser embutido em outro site (clickjacking).
const securityHeaders = [
  // Só tem efeito em HTTPS (o navegador ignora em http://localhost). Sem includeSubDomains/preload: difícil de desfazer.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" }, // mesmo efeito, para navegadores antigos
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Hosts extras que podem acessar o dev server (ex.: IP da rede). Sem isso o Next bloqueia os assets de dev.
  allowedDevOrigins: process.env.DEV_HOSTS?.split(",").map((h) => h.trim()).filter(Boolean),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
