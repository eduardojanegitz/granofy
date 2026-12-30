"use client";
import { motion } from "motion/react";
import { TODAY, type Goal } from "@/data/demo";
import { monthOf, monthName, shiftMonth } from "@/domain/dates";
import { requiredContribution } from "@/domain/forecast";
import { useStore } from "@/state/store";
import { Icon } from "@/ui/Icon";
import { Money, AnimatedMoney, ScreenStates, PageTitle } from "@/ui/primitives";

const monthsUntil = (deadline: string) => { let n = 1; while (shiftMonth(monthOf(TODAY), n) < deadline) n++; return n; };

export function Goals() {
  const l = useStore();
  const change = (id: string, p: Partial<Goal>) => l.setGoals((ms) => ms.map((m) => (m.id === id ? { ...m, ...p } : m)));
  return (
    <ScreenStates empty={{ title: "Nenhuma meta por enquanto", text: "Uma meta tem valor e prazo. O app calcula quanto guardar por mês e já desconta isso da previsão." }}>
      <PageTitle>Metas</PageTitle>
      <div className="grid gap-10 xl:grid-cols-2">
        {l.goals.map((m) => {
          const pct = Math.min(1, m.saved / m.target);
          const required = requiredContribution(m.target, m.saved, TODAY, m.deadline);
          const isEnough = m.contribution >= required;
          return (
            <section key={m.id} aria-label={m.name}>
              <div className="relative overflow-hidden rounded-[28px] bg-raised">
                <Face m={m} />
                <motion.div className="on-cream absolute inset-0 bg-cream text-night" aria-hidden initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: `inset(0 ${(1 - pct) * 100}% 0 0)` }} transition={{ duration: 0.8, ease: [0.12, 0.9, 0.2, 1] }}><Face m={m} /></motion.div>
              </div>
              <p className="mt-4 text-lg">Para chegar em {monthName(m.deadline)} de {m.deadline.slice(0, 4)}, guarde <strong><AnimatedMoney amount={required} className="tabular" /> por mês</strong>.</p>
              <p className="mt-1 flex items-center gap-2 text-mist"><Icon name={isEnough ? "check" : "alert"} className="size-5" />{isEnough ? <span>Seu aporte de <Money amount={m.contribution} /> dá conta.</span> : <span>Seu aporte hoje é de <Money amount={m.contribution} />.</span>}</p>
              <label className="mt-3 block font-semibold">Mudar o prazo
                <input type="range" min={1} max={36} value={monthsUntil(m.deadline)} aria-valuetext={`${monthName(m.deadline)} de ${m.deadline.slice(0, 4)}`} onChange={(e) => change(m.id, { deadline: shiftMonth(monthOf(TODAY), Number(e.target.value)) })} className="h-11 w-full accent-cream" />
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn" onClick={() => { const before = m.saved; change(m.id, { saved: Math.min(m.target, m.saved + m.contribution) }); l.notify("Aporte registrado", () => change(m.id, { saved: before })); }} disabled={m.saved >= m.target}>Registrar aporte</button>
                {!isEnough && <button type="button" className="btn-quiet" onClick={() => change(m.id, { contribution: required })}>Ajustar aporte</button>}
              </div>
            </section>
          );
        })}
      </div>
    </ScreenStates>
  );
}
function Face({ m }: { m: Goal }) {
  return (
    <div className="p-5 sm:p-7">
      <p className="whitespace-nowrap text-lg font-bold">{m.name}</p>
      <p className="figure mt-6 text-6xl">{Math.floor((m.saved / m.target) * 100)}%</p>
      <p className="mt-3 whitespace-nowrap font-semibold"><Money amount={m.saved} /> de <Money amount={m.target} /></p>
    </div>
  );
}
