"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ACCOUNTS, TODAY, RECURRING } from "@/data/demo";
import { shortMonth, monthName } from "@/domain/dates";
import { formatBRL, parseCents } from "@/domain/money";
import { forecast, simulatePurchase, type ForecastPoint } from "@/domain/forecast";
import { useStore } from "@/state/store";
import { Icon } from "@/ui/Icon";
import { AddEntryButton, Money, AnimatedMoney, ScreenStates, PageTitle, useBRL } from "@/ui/primitives";

const CARD = ACCOUNTS.find((c) => c.card)!.card!;

export function Forecast() {
  const l = useStore();
  const [months, setMonths] = useState(6);
  const [sel, setSel] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [times, setTimes] = useState(10);
  const purchase = parseCents(amount);
  const base = forecast({ ...l.input, months });
  const scenario = purchase ? forecast({ ...l.input, months, cardBills: simulatePurchase(l.input.cardBills, purchase, times, TODAY, CARD) }) : null;
  const i = Math.min(sel ?? months, months);
  const shown = (scenario ?? base)[i]!;
  const lowest = scenario?.reduce((a, b) => (b.balance < a.balance ? b : a));

  return (
    <ScreenStates empty={{ title: "Ainda não dá para prever", text: "Com receitas, contas fixas e alguns gastos, o app projeta seu saldo de 3 a 12 meses.", action: <AddEntryButton /> }}>
      <PageTitle extra={
        <div role="group" aria-label="Período" className="flex rounded-2xl bg-surface p-1">
          {[3, 6, 12].map((m) => <button key={m} type="button" aria-pressed={months === m} onClick={() => { setMonths(m); setSel(null); }} className="min-h-11 rounded-xl px-4 font-bold text-mist aria-pressed:bg-cream aria-pressed:text-night">{m} meses</button>)}
        </div>}>Previsão</PageTitle>
      <div className="grid gap-9 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:gap-14">
        <section aria-label="Saldo previsto" className="min-w-0">
          <p className="text-lg text-mist">{scenario ? "Com a compra, no" : "No"} fim de {monthName(shown.month)} de {shown.month.slice(0, 4)}, sua conta deve ter</p>
          <p className="figure mt-1 text-[clamp(3rem,14vw,5rem)]"><AnimatedMoney amount={shown.balance} /></p>
          <p className="mt-2">{shown.min === shown.max ? "Só compromissos já conhecidos." : <>Faixa provável: de <Money amount={shown.min} /> a <Money amount={shown.max} /></>}</p>
          <Chart base={base} scenario={scenario} sel={i} onSelect={setSel} />
          <p className="mt-4 flex gap-2 text-sm text-mist"><Icon name="alert" className="size-5" /><span>Previsão preliminar: há só {RECURRING.monthsOfHistory} meses de histórico. Aqui a compra no cartão conta no vencimento da fatura, não na data da compra.</span></p>
          <h2 className="mt-8 text-2xl font-bold tracking-tight">De onde vem {monthName(shown.month)}</h2>
          <ul className="mt-2">
            {shown.items.map((it) => (
              <li key={it.label} className="flex min-h-12 items-center justify-between gap-4 border-b border-line py-2"><span>{it.label}</span>
                <span className={`inline-flex items-center gap-1 font-bold ${it.amount > 0 ? "text-money-in" : "text-money-out"}`}><Icon name={it.amount > 0 ? "moneyIn" : "moneyOut"} className="size-4" /><span className="sr-only">{it.amount > 0 ? "Entra" : "Sai"}</span><Money amount={Math.abs(it.amount)} /></span></li>
            ))}
          </ul>
        </section>
        <div className="grid content-start gap-9">
          <section aria-labelledby="what-if" className="rounded-[28px] bg-surface p-5 sm:p-7">
            <h2 id="what-if" className="text-3xl font-extrabold tracking-tight">E se eu comprar…</h2>
            <p className="mt-1 text-mist">É só uma simulação. Nada muda nos seus dados.</p>
            <label className="mt-5 block font-semibold">Valor da compra<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="4.000" className="field mt-1 text-xl font-semibold placeholder:text-[#8f9ac9]" /></label>
            {amount && !purchase && <p className="mt-2 text-sm font-semibold">Escreva um valor como 4.000 ou 4000,50.</p>}
            <label className="mt-4 block font-semibold">Em {times === 1 ? "1 vez" : `${times} vezes`}<input type="range" min={1} max={24} value={times} onChange={(e) => setTimes(Number(e.target.value))} className="mt-2 h-11 w-full accent-tangerine" /></label>
            <div aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                {lowest && purchase ? (
                  <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    <p className="text-lg">{lowest.balance < 0 ? <>Seu saldo ficaria negativo em <strong>{monthName(lowest.month)}</strong>: <strong><Money amount={lowest.balance} /></strong>.</> : <>Seu menor saldo seria <strong><Money amount={lowest.balance} /></strong>, no fim de {monthName(lowest.month)}.</>}</p>
                    <button type="button" className="btn-quiet mt-4" onClick={() => setAmount("")}>Limpar simulação</button>
                  </motion.div>
                ) : <button type="button" className="btn" onClick={() => { setAmount("4.000"); setTimes(10); }}>Testar {formatBRL(400000)} em 10x</button>}
              </AnimatePresence>
            </div>
          </section>
          <Link href="/demo/goals" className="flex min-h-16 items-center gap-3 border-y border-line py-3 lg:hidden"><Icon name="goal" /><span className="flex-1"><strong className="block">Metas</strong><span className="text-sm text-mist">Os aportes já entram nesta previsão</span></span><Icon name="chevron" className="size-5" /></Link>
        </div>
      </div>
    </ScreenStates>
  );
}

const L = 640, A = 280;
function Chart({ base, scenario, sel, onSelect }: { base: ForecastPoint[]; scenario: ForecastPoint[] | null; sel: number; onSelect: (i: number) => void }) {
  const brl = useBRL();
  const all = [...base, ...(scenario ?? [])];
  const max = Math.max(...all.map((p) => p.max), 100000), min = Math.min(0, ...all.map((p) => p.min));
  const x = (i: number) => 22 + (i / (base.length - 1)) * (L - 44);
  const y = (v: number) => 14 + ((max - v) / (max - min)) * (A - 58);
  const line = (ps: ForecastPoint[]) => ps.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.balance).toFixed(1)}`).join("");
  const band = (ps: ForecastPoint[]) => `${ps.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.max).toFixed(1)}`).join("")}${ps.map((p, i) => `L${x(i).toFixed(1)} ${y(p.min).toFixed(1)}`).reverse().join("")}Z`;
  const step = base.length > 8 ? 2 : 1;
  const active = scenario ?? base;
  return (
    <figure className="mt-5">
      <svg viewBox={`0 0 ${L} ${A}`} className="w-full touch-pan-y" aria-hidden onPointerDown={seek} onPointerMove={(e) => { if (e.pointerType === "mouse" || e.buttons) seek(e); }}>
        <path d={band(active)} fill="#8FA2EA" opacity=".24" />
        <path d={`M22 ${y(0)}H${L - 22}`} stroke="#6D7AB8" strokeWidth="2" />
        <text x={L - 22} y={y(0) - 7} textAnchor="end" fill="#B4BDDF" fontSize="16">zero</text>
        <path d={`M${x(sel)} 8V${A - 34}`} stroke="#B4BDDF" strokeWidth="2" strokeDasharray="3 5" />
        {scenario && <path d={line(base)} fill="none" stroke="#8FA2EA" strokeWidth="3" strokeDasharray="7 6" />}
        <motion.path key={base.length} d={line(active)} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: [0.12, 0.9, 0.2, 1] }} fill="none" stroke="#FFF3E0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(sel)} cy={y(active[sel]!.balance)} r="9" fill="#FFF3E0" stroke="#0B1026" strokeWidth="4" />
        {base.map((p, i) => i % step === 0 && <text key={p.month} x={x(i)} y={A - 8} textAnchor="middle" fontSize="18" fontWeight={i === sel ? 800 : 500} fill={i === sel ? "#FFF3E0" : "#B4BDDF"}>{shortMonth(p.month)}</text>)}
      </svg>
      <figcaption>
        {scenario && <span className="mb-2 flex flex-wrap gap-x-5 text-sm"><span className="inline-flex items-center gap-2"><svg width="22" height="6" aria-hidden><path d="M0 3h22" stroke="#FFF3E0" strokeWidth="4" /></svg>Com a compra</span><span className="inline-flex items-center gap-2 text-mist"><svg width="22" height="6" aria-hidden><path d="M0 3h22" stroke="#8FA2EA" strokeWidth="3" strokeDasharray="5 4" /></svg>Sem a compra</span></span>}
        <label className="flex items-center gap-3 text-sm text-mist">Mês<input type="range" min={0} max={base.length - 1} value={sel} onChange={(e) => onSelect(Number(e.target.value))} aria-valuetext={`${monthName(active[sel]!.month)}: ${brl(active[sel]!.balance)}`} className="h-11 flex-1 accent-cream" /></label>
        <details><summary className="flex min-h-11 list-none items-center gap-1 text-sm font-bold"><Icon name="chevron" className="size-4" />Ver em tabela</summary>
          <div className="overflow-x-auto"><table className="tabular w-full text-sm"><thead><tr className="text-left text-mist"><th className="py-1 pr-3 font-semibold">Mês</th><th className="pr-3 text-right font-semibold">Mínimo</th><th className="pr-3 text-right font-semibold">Provável</th><th className="text-right font-semibold">Máximo</th></tr></thead>
            <tbody>{active.map((p) => <tr key={p.month} className="border-t border-line"><th scope="row" className="py-1.5 pr-3 text-left font-semibold">{shortMonth(p.month)}/{p.month.slice(2, 4)}</th><td className="pr-3 text-right">{brl(p.min)}</td><td className="pr-3 text-right font-bold">{brl(p.balance)}</td><td className="text-right">{brl(p.max)}</td></tr>)}</tbody></table></div></details>
      </figcaption>
    </figure>
  );
  function seek(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    onSelect(Math.max(0, Math.min(base.length - 1, Math.round((((e.clientX - r.left) / r.width) * L - 22) / ((L - 44) / (base.length - 1))))));
  }
}
