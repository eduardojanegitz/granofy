import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Mona_Sans } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { marca } from "@/config/marca";
import { RegistrarSW } from "@/ui/RegistrarSW";
import "./globals.css";

const numero = Bricolage_Grotesque({ subsets: ["latin"], axes: ["wdth", "opsz"], variable: "--fonte-numero", display: "swap" });
const texto = Mona_Sans({ subsets: ["latin"], variable: "--fonte-texto", display: "swap" });

export const metadata: Metadata = {
  title: { default: marca.nome, template: `%s | ${marca.nome}` }, description: marca.slogan, robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: marca.nome, statusBarStyle: "black-translucent" }, icons: { icon: "/icone.svg", apple: "/icone-180.png" },
};
export const viewport: Viewport = { themeColor: "#0B1026", viewportFit: "cover" };

export default async function Layout({ children }: { children: ReactNode }) {
  await headers(); // O nonce da CSP muda a cada pedido: nenhuma página pode ser estática.
  return (
    <html lang="pt-BR" className={`${numero.variable} ${texto.variable}`}>
      <body>{children}<RegistrarSW /></body>
    </html>
  );
}
