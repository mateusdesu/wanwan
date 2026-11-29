import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wanwan",
    short_name: "Wanwan",
    description: "Plano alimentar, calorias e macros no dia a dia.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    background_color: "#ecefe4",
    theme_color: "#4d6a36",
    lang: "pt-BR",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
