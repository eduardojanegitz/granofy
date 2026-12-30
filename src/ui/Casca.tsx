"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { marca } from "@/config/marca";
import { useLoja, type Situacao } from "@/estado/loja";
import { Icone } from "./Icone";
import { Lancamento } from "./Lancamento";
import { Folha } from "./pecas";

const ROTAS = [
  { href: "/demo", nome: "Início", icone: "inicio" },
  { href: "/demo/transacoes", nome: "Transações", icone: "lista" },
  { href: "/demo/limites", nome: "Limites", icone: "limite" },
  { href: "/demo/previsao", nome: "Previsão", icone: "futuro" },
  { href: "/demo/metas", nome: "Metas", icone: "meta" },
  { href: "/demo/retrospectiva", nome: "Retrospectiva", icone: "filme" },
];
const SITUACOES: { id: Situacao; nome: string; texto: string }[] = [
  { id: "atencao", nome: "Pede atenção", texto: "Um limite perto do fim e transações sem categoria" },
  { id: "calma", nome: "Mês tranquilo", texto: "Gastos abaixo do ritmo esperado" },
  { id: "vazio", nome: "Primeiro acesso", texto: "Nenhum dado ainda" },
  { id: "carregando", nome: "Carregando", texto: "Busca em andamento" },
  { id: "erro", nome: "Erro", texto: "O servidor não respondeu" },
  { id: "offline", nome: "Sem conexão", texto: "Lançamentos ficam na fila" },
];

export function Casca({ children }: { children: ReactNode }) {
  const rota = usePathname();
  const l = useLoja();
  const { aviso, setAviso } = l;
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso, setAviso]);

  if (rota === "/demo/retrospectiva") return <MotionConfig reducedMotion="user"><main>{children}</main></MotionConfig>;
  const item = (r: (typeof ROTAS)[number]) => (
    <Link key={r.href} href={r.href} aria-current={rota === r.href ? "page" : undefined}
      className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[0.75rem] font-semibold text-nevoa aria-[current]:text-creme lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-3 lg:text-base lg:aria-[current]:bg-relevo">
      <Icone nome={r.icone} />{r.nome}
    </Link>
  );
  const lancar = <button type="button" onClick={() => l.setLancando(true)} className="botao"><Icone nome="mais" /><span>Lançar</span></button>;

  return (
    <MotionConfig reducedMotion="user">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-creme focus:p-3 focus:text-noite">Ir para o conteúdo</a>
      <div className="mx-auto max-w-[1360px] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-1 lg:p-6">
          <p className="mb-6 px-3 font-numero text-3xl font-extrabold tracking-tighter">{marca.nome}</p>
          <nav aria-label="Principal" className="flex flex-col gap-1">{ROTAS.map(item)}</nav>
          <div className="mt-6 grid">{lancar}</div>
        </aside>
        <div className="min-w-0 px-4 pb-32 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 lg:px-10 lg:pb-16 lg:pt-6">
          <div className="mb-3 flex items-center justify-between lg:justify-end">
            <p className="font-numero text-2xl font-extrabold tracking-tighter lg:hidden">{marca.nome}</p>
            <div className="-mr-2 flex items-center">
              <button type="button" className="flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-nevoa" onClick={() => l.setDemoAberta(true)}><Icone nome="ajustes" className="size-5" />Demonstração</button>
              <button type="button" aria-pressed={l.oculto} aria-label="Ocultar valores" className="grid size-11 place-items-center" onClick={() => l.setOculto(!l.oculto)}><Icone nome={l.oculto ? "olhoFechado" : "olho"} /></button>
            </div>
          </div>
          <p className="mb-4 flex flex-wrap items-center justify-between gap-x-4 rounded-2xl border-2 border-linha px-4 text-sm"><span className="py-2">Exemplo com dados fictícios. Nada aqui é salvo.</span><Link href="/" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Sair do exemplo</Link></p>
          {l.situacao === "offline" && <p role="status" className="mb-4 rounded-2xl bg-relevo px-4 py-3 text-sm">Sem conexão. Você pode lançar normalmente: tudo fica na fila e sincroniza ao abrir o app com internet.</p>}
          <main id="conteudo" tabIndex={-1} className="outline-none">{children}</main>
        </div>
      </div>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-center border-t border-linha bg-noite px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {ROTAS.slice(0, 2).map(item)}
        <button type="button" aria-label="Lançar" onClick={() => l.setLancando(true)} className="botao mx-auto -mt-6 size-16 rounded-[22px] p-0"><Icone nome="mais" className="size-8" /></button>
        {ROTAS.slice(2, 4).map(item)}
      </nav>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-28 z-30 flex justify-center lg:bottom-8">
        {aviso && (
          <div key={aviso.chave} className="pointer-events-auto flex border-2 border-creme bg-noite text-creme items-center gap-4 rounded-2xl py-1 pl-4 pr-2 font-semibold">
            <span className="py-2">{aviso.texto}</span>
            {aviso.desfazer && <button type="button" className="min-h-11 px-2 font-extrabold underline underline-offset-4" onClick={() => { aviso.desfazer?.(); setAviso(null); }}>Desfazer</button>}
          </div>
        )}
      </div>
      <Folha aberta={l.lancando} aoFechar={() => l.setLancando(false)} titulo="Lançar"><Lancamento /></Folha>
      <Folha aberta={l.demoAberta} aoFechar={() => l.setDemoAberta(false)} titulo="Demonstração">
        <p className="mb-3 text-nevoa">Troque a situação para ver cada estado do protótipo. Os dados são fictícios e hoje é sempre 18/12/2026.</p>
        <div className="grid">
          {SITUACOES.map((s) => (
            <button key={s.id} type="button" aria-pressed={l.situacao === s.id} onClick={() => { l.mudarSituacao(s.id); l.setDemoAberta(false); }}
              className="flex min-h-14 items-center justify-between gap-3 border-b border-linha py-2 text-left">
              <span><span className="block font-bold">{s.nome}</span><span className="text-sm text-nevoa">{s.texto}</span></span>
              {l.situacao === s.id && <Icone nome="certo" />}
            </button>
          ))}
        </div>
        <Link href="/demo/mascote" onClick={() => l.setDemoAberta(false)} className="botao-quieto mt-5 w-full">Ver todos os estados da capivara</Link>
      </Folha>
    </MotionConfig>
  );
}
