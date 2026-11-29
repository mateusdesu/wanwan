import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
