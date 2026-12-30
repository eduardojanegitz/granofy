import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Mona_Sans } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { RegisterServiceWorker } from "@/ui/RegisterServiceWorker";
import "./globals.css";

const displayFont = Bricolage_Grotesque({ subsets: ["latin"], axes: ["wdth", "opsz"], variable: "--face-display", display: "swap" });
const text = Mona_Sans({ subsets: ["latin"], variable: "--face-text", display: "swap" });

export const metadata: Metadata = {
  title: { default: brand.name, template: `%s | ${brand.name}` }, description: brand.slogan, robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: brand.name, statusBarStyle: "black-translucent" }, icons: { icon: "/icon.svg", apple: "/icon-180.png" },
};
export const viewport: Viewport = { themeColor: "#0B1026", viewportFit: "cover" };

export default async function Layout({ children }: { children: ReactNode }) {
  await headers(); // O nonce da CSP muda a cada pedido: nenhuma página pode ser estática.
  return (
    <html lang="pt-BR" className={`${displayFont.variable} ${text.variable}`}>
      <body>{children}<RegisterServiceWorker /></body>
    </html>
  );
}
