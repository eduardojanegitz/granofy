"use client";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { formatBRL } from "@/domain/money";
import { useStore } from "@/state/store";
import { Capybara } from "./Capybara";
import { Icon } from "./Icon";

export function useBRL() {
  const { hidden } = useStore();
  return (c: number) => (hidden ? "R$\u00a0••••" : formatBRL(c));
}
export function Money({ amount, className = "" }: { amount: number; className?: string }) {
  const brl = useBRL();
  const { hidden } = useStore();
  return <span className={`tabular ${className}`} aria-label={hidden ? "valor oculto" : undefined}>{brl(amount)}</span>;
}
/** Conta do valor anterior até o novo. Leitor de tela recebe só o valor final. */
export function AnimatedMoney({ amount, className = "" }: { amount: number; className?: string }) {
  const { hidden } = useStore();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(amount);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = previous.current;
    previous.current = amount;
    if (hidden) { el.textContent = "R$\u00a0••••"; return; }
    if (reduced || from === amount) { el.textContent = formatBRL(amount); return; }
    const c = animate(from, amount, { duration: 0.6, ease: [0.12, 0.9, 0.2, 1], onUpdate: (v) => { el.textContent = formatBRL(Math.round(v)); } });
    return () => { c.stop(); el.textContent = formatBRL(amount); };
  }, [amount, hidden, reduced]);
  return <span className={className}><span ref={ref} aria-hidden>{formatBRL(amount)}</span><span className="sr-only">{hidden ? "valor oculto" : formatBRL(amount)}</span></span>;
}

export function PageTitle({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return <header className="mb-6 flex flex-wrap items-end justify-between gap-3"><h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">{children}</h1>{extra}</header>;
}

/** Folha inferior no celular e janela no desktop. <dialog> nativo cuida de foco, Esc e fundo inerte. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && d && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none bg-transparent p-0 sm:m-auto sm:max-w-lg">
      {open && (
        <div className="max-h-[92dvh] overflow-y-auto rounded-t-[28px] bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[28px]">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Fechar" className="-mr-2 grid size-11 place-items-center"><Icon name="close" /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Estados de carregando, erro e vazio, iguais em todas as telas. */
export function ScreenStates({ children, empty }: { children: ReactNode; empty?: { title: string; text: string; action?: ReactNode } }) {
  const { demoState, changeDemoState, empty: noData } = useStore();
  if (demoState === "loading")
    return (
      <div role="status" className="grid justify-items-center gap-4 py-6">
        <Capybara mood="thinking" className="w-44" />
        <p className="text-mist">Buscando suas transações</p>
        <div className="w-full space-y-3" aria-hidden>{[72, 100, 88, 94].map((w) => <div key={w} className="pulse h-12 rounded-2xl bg-surface" style={{ width: `${w}%` }} />)}</div>
      </div>
    );
  if (demoState === "error")
    return (
      <div role="alert" className="grid max-w-lg gap-3 py-6">
        <Capybara mood="thinking" className="w-52" />
        <h2 className="text-3xl font-bold tracking-tight">Não deu para buscar seus dados</h2>
        <p className="text-mist">O servidor não respondeu. O que você já lançou continua salvo.</p>
        <button type="button" className="btn mt-2 justify-self-start" onClick={() => changeDemoState("attention")}>Tentar de novo</button>
      </div>
    );
  if (noData && empty)
    return (
      <div className="grid max-w-lg gap-3 py-6">
        <Capybara mood="no-data" className="w-52" />
        <h2 className="text-3xl font-bold tracking-tight">{empty.title}</h2>
        <p className="text-mist">{empty.text}</p>
        {empty.action}
      </div>
    );
  return children;
}
export function AddEntryButton({ children = "Lançar um gasto" }: { children?: ReactNode }) {
  const { setIsAdding } = useStore();
  return <button type="button" className="btn mt-2 justify-self-start" onClick={() => setIsAdding(true)}>{children}</button>;
}
