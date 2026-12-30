"use client";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ACCOUNTS, TODAY } from "@/data/demo";
import { merchantKey, normalizeText } from "@/domain/categories";
import { relativeDate } from "@/domain/dates";
import type { Transaction } from "@/domain/types";
import { needsReview, useStore, type Scope } from "@/state/store";
import { Icon } from "@/ui/Icon";
import { AddEntryButton, Money, ScreenStates, PageTitle } from "@/ui/primitives";

type Filter = "all" | "review" | "expenses" | "income";
const FILTERS: { id: Filter; name: string }[] = [{ id: "all", name: "Todas" }, { id: "review", name: "A revisar" }, { id: "expenses", name: "Gastos" }, { id: "income", name: "Receitas" }];
const TYPE_LABELS: Partial<Record<Transaction["type"], string>> = { transfer: "Entre suas contas, não conta como gasto", card_payment: "Fatura, não conta como gasto", refund: "Estorno", income: "Receita" };
const smooth = { duration: 0.24, ease: [0.12, 0.9, 0.2, 1] as const };

function Amount({ t, className = "" }: { t: Transaction; className?: string }) {
  const isInflow = t.type === "income" || t.type === "refund";
  return <span className={`tabular inline-flex items-center gap-1 font-bold ${isInflow ? "text-money-in" : ""} ${className}`}>{isInflow && <><Icon name="moneyIn" className="size-4" /><span className="sr-only">Entrada de </span></>}<Money amount={t.amount} /></span>;
}

export function Transactions({ initial }: { initial: Filter }) {
  const l = useStore();
  const [filter, setFilter] = useState<Filter>(initial);
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const list = l.pastTransactions
    .filter((t) => (filter === "review" ? needsReview(t) : filter === "expenses" ? t.type === "expense" : filter === "income" ? t.type === "income" || t.type === "refund" : true))
    .filter((t) => !search || normalizeText(t.description).includes(normalizeText(search)))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const days = [...new Set(list.map((t) => t.date))];
  const selected = l.transactions.find((t) => t.id === openId);

  return (
    <ScreenStates empty={{ title: "Nenhuma transação ainda", text: "Escreva seu primeiro gasto em uma linha. A importação de OFX e CSV chega na etapa 3.", action: <AddEntryButton /> }}>
      <PageTitle>Transações</PageTitle>
      <div className="mb-6 flex flex-col gap-3 xl:flex-row">
        <label className="relative flex-1"><span className="sr-only">Buscar por descrição</span><Icon name="search" className="pointer-events-none absolute left-3.5 top-3 size-6 text-mist" /><input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar" className="field pl-12 placeholder:text-mist" /></label>
        <div role="group" aria-label="Filtro" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className="min-h-11 rounded-xl border-[1.5px] border-[#6d7ab8] px-3 text-sm font-bold aria-pressed:border-cream aria-pressed:bg-cream aria-pressed:text-night">{f.name}{f.id === "review" && l.toReview.length > 0 ? ` (${l.toReview.length})` : ""}</button>
          ))}
        </div>
      </div>
      <LayoutGroup>
        {list.length === 0 && (
          <div className="py-8"><p className="text-xl font-bold">{filter === "review" && !search ? "Tudo revisado" : "Nada encontrado"}</p><p className="text-mist">{filter === "review" && !search ? "Todas as transações têm categoria." : "Tente outra palavra ou outro filtro."}</p>
            <button type="button" className="btn-quiet mt-4" onClick={() => { setFilter("all"); setSearch(""); }}>Ver todas</button></div>
        )}
        <div className="xl:columns-2 xl:gap-12">
          {days.map((d) => (
            <section key={d} className="mb-7 break-inside-avoid" aria-label={relativeDate(d, TODAY)}>
              <h2 className="font-sans text-base font-bold text-mist">{relativeDate(d, TODAY)}</h2>
              <ul>
                {list.filter((t) => t.date === d).map((t) => {
                  const c = l.categories.find((x) => x.id === t.categoryId);
                  return (
                    <li key={t.id} className="border-b border-line">
                      <button type="button" onClick={() => setOpenId(t.id)} className="flex min-h-16 w-full items-center gap-3 py-2 text-left">
                        <Icon name={c?.icon ?? (t.type === "expense" ? "question" : t.type === "income" || t.type === "refund" ? "moneyIn" : "repeat")} color={c?.color} />
                        <span className="min-w-0 flex-1">
                          <motion.span layoutId={`d-${t.id}`} layout="position" transition={smooth} className="block truncate font-bold">{t.description}</motion.span>
                          <span className="block text-sm text-mist">{c?.name ?? TYPE_LABELS[t.type] ?? "Sem categoria"}{t.installment ? `, parcela ${t.installment.n} de ${t.installment.total}` : ""}{t.pending ? ", pendente" : ""}{t.queued ? ", na fila" : ""}</span>
                        </span>
                        <motion.span layoutId={`v-${t.id}`} layout="position" transition={smooth}><Amount t={t} /></motion.span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
        <AnimatePresence>{selected && <Detail key={selected.id} t={selected} close={() => setOpenId(null)} />}</AnimatePresence>
      </LayoutGroup>
    </ScreenStates>
  );
}

function Detail({ t, close }: { t: Transaction; close: () => void }) {
  const l = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  const current = l.categories.find((c) => c.id === t.categoryId);
  const similar = l.transactions.filter((x) => x.id !== t.id && merchantKey(x.description) === merchantKey(t.description)).length;
  const apply = (e: Scope) => { if (chosen) l.recategorize(t, chosen, e); close(); };
  return (
    <dialog ref={ref} aria-label={`Detalhe de ${t.description}`} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none bg-transparent p-0 sm:m-auto sm:max-w-lg">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={smooth} className="max-h-[92dvh] overflow-y-auto rounded-t-[28px] bg-surface p-5 pb-8 sm:rounded-[28px]">
        <div className="flex items-start justify-between gap-3">
          <motion.h2 layoutId={`d-${t.id}`} layout="position" transition={smooth} className="text-2xl font-bold tracking-tight">{t.description}</motion.h2>
          <button type="button" onClick={close} aria-label="Fechar" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center"><Icon name="close" /></button>
        </div>
        <motion.p layoutId={`v-${t.id}`} layout="position" transition={smooth} className="figure mt-1 text-5xl"><Amount t={t} /></motion.p>
        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
          <dt className="text-mist">Data</dt><dd>{relativeDate(t.date, TODAY)}</dd>
          <dt className="text-mist">Conta</dt><dd>{ACCOUNTS.find((c) => c.id === t.accountId)?.name}</dd>
          {t.installment && <><dt className="text-mist">Parcela</dt><dd>{t.installment.n} de {t.installment.total}</dd></>}
          {t.pending && <><dt className="text-mist">Situação</dt><dd>Pendente. O valor ainda pode mudar.</dd></>}
          {t.type === "expense" || t.type === "refund" ? <><dt className="text-mist">Categoria</dt><dd>{current?.name ?? "Sem categoria"}{t.reason && <span className="block text-sm text-mist">{t.reason}</span>}</dd></> : <><dt className="text-mist">Tipo</dt><dd>{TYPE_LABELS[t.type]}</dd></>}
        </dl>
        {(t.type === "expense" || t.type === "refund") && (
          <fieldset className="mt-6">
            <legend className="mb-2 font-bold">{current ? "Mudar categoria" : "Escolher categoria"}</legend>
            <div className="grid grid-cols-2 gap-2">
              {l.categories.map((c) => (
                <label key={c.id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-line px-2.5 text-[0.9rem] font-semibold has-checked:border-cream has-checked:bg-raised has-focus-visible:outline-3 has-focus-visible:outline-tangerine">
                  <input type="radio" name="category" className="sr-only" checked={(chosen ?? t.categoryId) === c.id} onChange={() => setChosen(c.id)} /><Icon name={c.icon} color={c.color} className="size-5" /><span className="min-w-0 truncate">{c.name}</span>
                </label>
              ))}
            </div>
            {chosen && chosen !== t.categoryId && (
              <div className="mt-5 grid gap-3" aria-live="polite">
                <p className="font-bold">Aplicar em quais?</p>
                <button type="button" className="btn" onClick={() => apply("future")}>Todas e as futuras</button>
                {similar > 0 && <button type="button" className="btn-quiet" onClick={() => apply("similar")}>Esta e {similar === 1 ? "mais 1 parecida" : `mais ${similar} parecidas`}</button>}
                <button type="button" className="btn-quiet" onClick={() => apply("this")}>Só esta</button>
              </div>
            )}
          </fieldset>
        )}
      </motion.div>
    </dialog>
  );
}
