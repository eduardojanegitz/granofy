"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone } from "@/ui/Icone";

export function Navegacao({ admin }: { admin: boolean }) {
  const rota = usePathname();
  const itens = [{ href: "/", nome: "Início", icone: "inicio" }, { href: "/conta", nome: "Conta", icone: "ajustes" }, ...(admin ? [{ href: "/convites", nome: "Convites", icone: "pata" }] : [])];
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-linha bg-noite px-1 pb-[env(safe-area-inset-bottom)] lg:static lg:flex-col lg:gap-1 lg:border-0 lg:p-0">
      {itens.map((r) => (
        <Link key={r.href} href={r.href} aria-current={rota === r.href ? "page" : undefined}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[0.75rem] font-semibold text-nevoa aria-[current]:text-creme lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-3 lg:text-base lg:aria-[current]:bg-relevo">
          <Icone nome={r.icone} />{r.nome}
        </Link>
      ))}
    </nav>
  );
}
