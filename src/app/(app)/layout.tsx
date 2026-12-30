import type { ReactNode } from "react";
import { marca } from "@/config/marca";
import { ehAdmin, exigirUsuario } from "@/servidor/sessao";
import { Navegacao } from "./Navegacao";

export default async function LayoutApp({ children }: { children: ReactNode }) {
  const u = await exigirUsuario();
  return (
    <div className="mx-auto max-w-[1360px] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-creme focus:p-3 focus:text-noite">Ir para o conteúdo</a>
      <header className="flex items-center px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:p-6">
        <p className="font-numero text-2xl font-extrabold tracking-tighter lg:mb-6 lg:px-3 lg:text-3xl">{marca.nome}</p>
        <Navegacao admin={ehAdmin(u.email)} />
      </header>
      <main id="conteudo" tabIndex={-1} className="min-w-0 px-4 pb-32 pt-6 outline-none sm:px-6 lg:px-10 lg:pb-16">{children}</main>
    </div>
  );
}
