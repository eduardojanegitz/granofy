import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: brand.name, short_name: brand.name, description: brand.slogan, lang: "pt-BR", start_url: "/", scope: "/", display: "standalone",
    background_color: "#0B1026", theme_color: "#0B1026",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
