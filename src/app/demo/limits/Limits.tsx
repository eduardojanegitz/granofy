"use client";
import { motion } from "motion/react";
import { TODAY } from "@/data/demo";
import { dayOf, daysInMonth, monthOf } from "@/domain/dates";
import { projectMonthEnd } from "@/domain/limits";
import { useStore } from "@/state/store";
import { Icon } from "@/ui/Icon";
import { AddEntryButton, Money, ScreenStates, PageTitle } from "@/ui/primitives";

const TODAY_PCT = (dayOf(TODAY) / daysInMonth(monthOf(TODAY))) * 100;

export function Limits() {
  const l = useStore();
  const overall = l.allowance;
  const pct = Math.round((overall.spent / overall.limit) * 100);
  const sorted = [...l.byCategory].sort((a, b) => b.spent / b.limit - a.spent / a.limit);
  const change = (id: string, delta: number) => l.setCategories((cs) => cs.map((c) => (c.id === id ? { ...c, limit: Math.max(5000, c.limit + delta) } : c)));
  return (
    <ScreenStates empty={{ title: "Seus limites aparecem aqui", text: "Depois do primeiro gasto, cada categoria mostra quanto já foi e quanto ainda cabe.", action: <AddEntryButton /> }}>
      <PageTitle>Limites</PageTitle>
      <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-14">
        <section className="plate on-cream self-start rounded-[28px] p-5 sm:p-7" aria-label="Limite geral">
          <p className="text-lg font-semibold">{pct}% do limite de dezembro</p>
          <p className="figure mt-1 text-6xl"><Money amount={overall.spent} /></p>
          <p className="mt-2 text-lg">de <Money amount={overall.limit} /></p>
          <div className="relative mt-5 h-6 overflow-hidden rounded-lg bg-cream-shade" aria-hidden><motion.div className="h-full origin-left bg-night" initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, overall.spent / overall.limit) }} transition={{ duration: 0.7, ease: [0.12, 0.9, 0.2, 1] }} /></div>
          <p className="mt-5">Você recebe um aviso em 80% e outro em 100%.</p>
          <p className="mt-2 text-sm">Nesta tela, a compra no cartão conta na data da compra. Parcelas contam uma por mês.</p>
        </section>
        <section aria-label="Por categoria">
          <p className="mb-1 flex items-center gap-2 text-sm text-mist"><svg width="4" height="18" aria-hidden><path d="M2 0v18" stroke="#FFF3E0" strokeWidth="3" /></svg>A marca vertical mostra em que ponto do mês estamos</p>
          <ul>
            {sorted.map((c) => {
              const projection = projectMonthEnd(l.transactions, l.bills, TODAY, c.id);
              const usage = c.spent / c.limit;
              return (
                <motion.li layout key={c.id} transition={{ duration: 0.24 }} className="border-b border-line">
                  <details className="group">
                    <summary className="list-none py-4">
                      <span className="flex items-center gap-3"><Icon name={c.icon} color={c.color} /><span className="flex-1 text-lg font-bold">{c.name}</span><Money amount={c.spent} className="font-bold" /></span>
                      <span className="relative mt-2.5 block h-5" aria-hidden>
                        <span className="absolute inset-0 overflow-hidden rounded-md bg-raised"><motion.span className="block h-full origin-left bg-[#8FA2EA]" initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0, Math.min(1, usage)) }} transition={{ duration: 0.7, ease: [0.12, 0.9, 0.2, 1] }} /></span>
                        <span className="absolute -inset-y-1 w-[3px] rounded bg-cream ring-2 ring-night" style={{ left: `${TODAY_PCT}%` }} />
                      </span>
                      <span className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm text-mist">
                        <span className={`inline-flex items-center gap-1.5 ${c.level === "free" ? "" : "font-bold text-cream"}`}>{c.level !== "free" && <Icon name="alert" className="size-4" />}{Math.round(usage * 100)}% usado{c.level === "near" ? ", perto do limite" : c.level === "reached" ? ", limite atingido" : ""}</span>
                        <span>{c.spent <= c.limit ? <>Restam <Money amount={c.limit - c.spent} /></> : <>Passou <Money amount={c.spent - c.limit} /></>}</span>
                      </span>
                    </summary>
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
                      <p className="max-w-[38ch]">{projection > c.limit ? <>Neste ritmo, dezembro fecha em <strong><Money amount={projection} /></strong>, <Money amount={projection - c.limit} /> acima.</> : <>Neste ritmo, dezembro fecha em <strong><Money amount={projection} /></strong>, dentro do limite.</>}</p>
                      <div className="flex items-center gap-2" role="group" aria-label={`Limite de ${c.name}`}>
                        <button type="button" className="btn-quiet size-11 p-0 text-2xl" aria-label="Diminuir R$ 50" onClick={() => change(c.id, -5000)}>−</button>
                        <span className="min-w-28 text-center" aria-live="polite"><span className="block text-xs text-mist">Limite</span><Money amount={c.limit} className="font-bold" /></span>
                        <button type="button" className="btn-quiet size-11 p-0 text-2xl" aria-label="Aumentar R$ 50" onClick={() => change(c.id, 5000)}>+</button>
                      </div>
                    </div>
                  </details>
                </motion.li>
              );
            })}
          </ul>
        </section>
      </div>
    </ScreenStates>
  );
}
