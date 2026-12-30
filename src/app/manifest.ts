import type { MetadataRoute } from "next";
import { marca } from "@/config/marca";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: marca.nome, short_name: marca.nome, description: marca.slogan, lang: "pt-BR", start_url: "/", scope: "/", display: "standalone",
    background_color: "#0B1026", theme_color: "#0B1026",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" }, { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-mascara-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
