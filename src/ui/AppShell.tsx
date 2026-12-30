"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { brand } from "@/config/brand";
import { useStore, type DemoState } from "@/state/store";
import { Icon } from "./Icon";
import { QuickEntry } from "./QuickEntry";
import { Sheet } from "./primitives";

const ROUTES = [
  { href: "/demo", name: "Início", icon: "home" },
  { href: "/demo/transactions", name: "Transações", icon: "list" },
  { href: "/demo/limits", name: "Limites", icon: "limit" },
  { href: "/demo/forecast", name: "Previsão", icon: "trend" },
  { href: "/demo/goals", name: "Metas", icon: "goal" },
  { href: "/demo/recap", name: "Retrospectiva", icon: "film" },
];
const DEMO_STATES: { id: DemoState; name: string; text: string }[] = [
  { id: "attention", name: "Pede atenção", text: "Um limite perto do fim e transações sem categoria" },
  { id: "calm", name: "Mês tranquilo", text: "Gastos abaixo do ritmo esperado" },
  { id: "empty", name: "Primeiro acesso", text: "Nenhum dado ainda" },
  { id: "loading", name: "Carregando", text: "Busca em andamento" },
  { id: "error", name: "Erro", text: "O servidor não respondeu" },
  { id: "offline", name: "Sem conexão", text: "Lançamentos ficam na fila" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const l = useStore();
  const { notice, setNotice } = l;
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice, setNotice]);

  if (pathname === "/demo/recap") return <MotionConfig reducedMotion="user"><main>{children}</main></MotionConfig>;
  const item = (r: (typeof ROUTES)[number]) => (
    <Link key={r.href} href={r.href} aria-current={pathname === r.href ? "page" : undefined}
      className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[0.75rem] font-semibold text-mist aria-[current]:text-cream lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-3 lg:text-base lg:aria-[current]:bg-raised">
      <Icon name={r.icon} />{r.name}
    </Link>
  );
  const addEntry = <button type="button" onClick={() => l.setIsAdding(true)} className="btn"><Icon name="plus" /><span>Lançar</span></button>;

  return (
    <MotionConfig reducedMotion="user">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-cream focus:p-3 focus:text-night">Ir para o conteúdo</a>
      <div className="mx-auto max-w-[1360px] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-1 lg:p-6">
          <p className="mb-6 px-3 font-display text-3xl font-extrabold tracking-tighter">{brand.name}</p>
          <nav aria-label="Principal" className="flex flex-col gap-1">{ROUTES.map(item)}</nav>
          <div className="mt-6 grid">{addEntry}</div>
        </aside>
        <div className="min-w-0 px-4 pb-32 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 lg:px-10 lg:pb-16 lg:pt-6">
          <div className="mb-3 flex items-center justify-between lg:justify-end">
            <p className="font-display text-2xl font-extrabold tracking-tighter lg:hidden">{brand.name}</p>
            <div className="-mr-2 flex items-center">
              <button type="button" className="flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-mist" onClick={() => l.setDemoOpen(true)}><Icon name="settings" className="size-5" />Demonstração</button>
              <button type="button" aria-pressed={l.hidden} aria-label="Ocultar valores" className="grid size-11 place-items-center" onClick={() => l.setHidden(!l.hidden)}><Icon name={l.hidden ? "eyeClosed" : "eye"} /></button>
            </div>
          </div>
          <p className="mb-4 flex flex-wrap items-center justify-between gap-x-4 rounded-2xl border-2 border-line px-4 text-sm"><span className="py-2">Exemplo com dados fictícios. Nada aqui é salvo.</span><Link href="/" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Sair do exemplo</Link></p>
          {l.demoState === "offline" && <p role="status" className="mb-4 rounded-2xl bg-raised px-4 py-3 text-sm">Sem conexão. Você pode lançar normalmente: tudo fica na fila e sincroniza ao abrir o app com internet.</p>}
          <main id="content" tabIndex={-1} className="outline-none">{children}</main>
        </div>
      </div>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-center border-t border-line bg-night px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {ROUTES.slice(0, 2).map(item)}
        <button type="button" aria-label="Lançar" onClick={() => l.setIsAdding(true)} className="btn mx-auto -mt-6 size-16 rounded-[22px] p-0"><Icon name="plus" className="size-8" /></button>
        {ROUTES.slice(2, 4).map(item)}
      </nav>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-28 z-30 flex justify-center lg:bottom-8">
        {notice && (
          <div key={notice.key} className="pointer-events-auto flex border-2 border-cream bg-night text-cream items-center gap-4 rounded-2xl py-1 pl-4 pr-2 font-semibold">
            <span className="py-2">{notice.text}</span>
            {notice.undo && <button type="button" className="min-h-11 px-2 font-extrabold underline underline-offset-4" onClick={() => { notice.undo?.(); setNotice(null); }}>Desfazer</button>}
          </div>
        )}
      </div>
      <Sheet open={l.isAdding} onClose={() => l.setIsAdding(false)} title="Lançar"><QuickEntry /></Sheet>
      <Sheet open={l.demoOpen} onClose={() => l.setDemoOpen(false)} title="Demonstração">
        <p className="mb-3 text-mist">Troque a situação para ver cada estado do protótipo. Os dados são fictícios e hoje é sempre 18/12/2026.</p>
        <div className="grid">
          {DEMO_STATES.map((s) => (
            <button key={s.id} type="button" aria-pressed={l.demoState === s.id} onClick={() => { l.changeDemoState(s.id); l.setDemoOpen(false); }}
              className="flex min-h-14 items-center justify-between gap-3 border-b border-line py-2 text-left">
              <span><span className="block font-bold">{s.name}</span><span className="text-sm text-mist">{s.text}</span></span>
              {l.demoState === s.id && <Icon name="check" />}
            </button>
          ))}
        </div>
        <Link href="/demo/mascot" onClick={() => l.setDemoOpen(false)} className="btn-quiet mt-5 w-full">Ver todos os estados da capivara</Link>
      </Sheet>
    </MotionConfig>
  );
}
