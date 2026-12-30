"use client";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { formatarBRL } from "@/domain/dinheiro";
import { useLoja } from "@/estado/loja";
import { Capivara } from "./Capivara";
import { Icone } from "./Icone";

export function useBRL() {
  const { oculto } = useLoja();
  return (c: number) => (oculto ? "R$\u00a0••••" : formatarBRL(c));
}
export function Dinheiro({ valor, className = "" }: { valor: number; className?: string }) {
  const brl = useBRL();
  const { oculto } = useLoja();
  return <span className={`tabular ${className}`} aria-label={oculto ? "valor oculto" : undefined}>{brl(valor)}</span>;
}
/** Conta do valor anterior até o novo. Leitor de tela recebe só o valor final. */
export function DinheiroVivo({ valor, className = "" }: { valor: number; className?: string }) {
  const { oculto } = useLoja();
  const reduzido = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const anterior = useRef(valor);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const de = anterior.current;
    anterior.current = valor;
    if (oculto) { el.textContent = "R$\u00a0••••"; return; }
    if (reduzido || de === valor) { el.textContent = formatarBRL(valor); return; }
    const c = animate(de, valor, { duration: 0.6, ease: [0.12, 0.9, 0.2, 1], onUpdate: (v) => { el.textContent = formatarBRL(Math.round(v)); } });
    return () => { c.stop(); el.textContent = formatarBRL(valor); };
  }, [valor, oculto, reduzido]);
  return <span className={className}><span ref={ref} aria-hidden>{formatarBRL(valor)}</span><span className="sr-only">{oculto ? "valor oculto" : formatarBRL(valor)}</span></span>;
}

export function Titulo({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return <header className="mb-6 flex flex-wrap items-end justify-between gap-3"><h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">{children}</h1>{extra}</header>;
}

/** Folha inferior no celular e janela no desktop. <dialog> nativo cuida de foco, Esc e fundo inerte. */
export function Folha({ aberta, aoFechar, titulo, children }: { aberta: boolean; aoFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (aberta && d && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>("[data-foco]")?.focus();
    }
    if (!aberta && d?.open) d.close();
  }, [aberta]);
  return (
    <dialog ref={ref} aria-label={titulo} onClose={aoFechar} onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}
      className="folha m-0 mt-auto max-h-[92dvh] w-full max-w-none bg-transparent p-0 sm:m-auto sm:max-w-lg">
      {aberta && (
        <div className="max-h-[92dvh] overflow-y-auto rounded-t-[28px] bg-superficie p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[28px]">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">{titulo}</h2>
            <button type="button" onClick={aoFechar} aria-label="Fechar" className="-mr-2 grid size-11 place-items-center"><Icone nome="fechar" /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Estados de carregando, erro e vazio, iguais em todas as telas. */
export function Estados({ children, vazio }: { children: ReactNode; vazio?: { titulo: string; texto: string; acao?: ReactNode } }) {
  const { situacao, mudarSituacao, vazio: semDados } = useLoja();
  if (situacao === "carregando")
    return (
      <div role="status" className="grid justify-items-center gap-4 py-6">
        <Capivara humor="pensativa" className="w-44" />
        <p className="text-nevoa">Buscando suas transações</p>
        <div className="w-full space-y-3" aria-hidden>{[72, 100, 88, 94].map((w) => <div key={w} className="pulsa h-12 rounded-2xl bg-superficie" style={{ width: `${w}%` }} />)}</div>
      </div>
    );
  if (situacao === "erro")
    return (
      <div role="alert" className="grid max-w-lg gap-3 py-6">
        <Capivara humor="pensativa" className="w-52" />
        <h2 className="text-3xl font-bold tracking-tight">Não deu para buscar seus dados</h2>
        <p className="text-nevoa">O servidor não respondeu. O que você já lançou continua salvo.</p>
        <button type="button" className="botao mt-2 justify-self-start" onClick={() => mudarSituacao("atencao")}>Tentar de novo</button>
      </div>
    );
  if (semDados && vazio)
    return (
      <div className="grid max-w-lg gap-3 py-6">
        <Capivara humor="sem-dados" className="w-52" />
        <h2 className="text-3xl font-bold tracking-tight">{vazio.titulo}</h2>
        <p className="text-nevoa">{vazio.texto}</p>
        {vazio.acao}
      </div>
    );
  return children;
}
export function BotaoLancar({ children = "Lançar um gasto" }: { children?: ReactNode }) {
  const { setLancando } = useLoja();
  return <button type="button" className="botao mt-2 justify-self-start" onClick={() => setLancando(true)}>{children}</button>;
}
