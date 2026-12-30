"use client";
import Link from "next/link";
import { BILLS, TODAY, TOTAL_LIMIT } from "@/data/demo";
import { relativeDate } from "@/domain/dates";
import { useStore } from "@/state/store";
import { Capybara } from "@/ui/Capybara";
import { PaceChart } from "@/ui/PaceChart";
import { Icon } from "@/ui/Icon";
import { AddEntryButton, Money, AnimatedMoney, ScreenStates } from "@/ui/primitives";
import { RiverScene } from "@/ui/RiverScene";
import { brand } from "@/config/brand";

export default function Home() {
  const l = useStore();
  if (l.empty)
    return (
      <div className="grid max-w-xl gap-3 py-4">
        <Capybara mood="welcome" className="w-64" />
        <h1 className="text-5xl font-extrabold tracking-tighter">Boas-vindas ao {brand.name}</h1>
        <p className="text-lg text-mist">Lance seu primeiro gasto e veja quanto ainda cabe no mês. Basta escrever algo como “45 mercado”.</p>
        <AddEntryButton>Lançar o primeiro gasto</AddEntryButton>
      </div>
    );
  const { allowance: f } = l;
  const isOver = f.allowance < 0;
  const dueDates = [...BILLS, { id: "fatura", name: "Fatura do Nubank", date: "2026-12-26", amount: l.currentCardBill, countsAsExpense: false }];
  return (
    <ScreenStates>
      <h1 className="sr-only">Início</h1>
      <div className="grid gap-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
        <section aria-label="Folga do mês" className="lg:sticky lg:top-6 lg:self-start">
          <RiverScene free={f.allowance / f.limit} mood={l.mood} />
          <div className="plate on-cream relative rounded-b-[28px] px-5 pb-5 pt-5 sm:px-7">
            <p className="text-lg font-semibold">{isOver ? "Você passou do limite do mês em" : "Você ainda pode gastar"}</p>
            <p className="figure mt-1 text-[clamp(3.4rem,17vw,5.6rem)] lg:text-[clamp(3.6rem,6.4vw,5.6rem)]"><AnimatedMoney amount={Math.abs(f.allowance)} /></p>
            <p className="mt-3 text-lg">{isOver ? "O próximo mês começa zerado, em 01/01." : <><strong><Money amount={f.perDay} /> por dia</strong> até 31/12</>}</p>
            <details className="mt-3 border-t-2 border-cream-shade pt-1">
              <summary className="flex min-h-11 list-none items-center gap-1 font-bold"><Icon name="chevron" className="size-5" />Como chegamos nesse valor</summary>
              <dl className="tabular grid grid-cols-[1fr_auto] gap-y-1.5 pb-1">
                <dt>Limite do mês</dt><dd className="text-right"><Money amount={f.limit} /></dd>
                <dt>Já gasto</dt><dd className="text-right">menos <Money amount={f.spent} /></dd>
                <dt>Contas que ainda vencem</dt><dd className="text-right">menos <Money amount={f.commitments} /></dd>
              </dl>
              <p className="mt-2 text-sm">Compras no cartão contam na data da compra. Por isso a fatura não entra de novo aqui.</p>
            </details>
          </div>
        </section>
        <div className="grid min-w-0 content-start gap-9">
          {(l.toReview.length > 0 || l.nearLimit.length > 0) ? (
            <section aria-labelledby="attention">
              <h2 id="attention" className="text-2xl font-bold tracking-tight">Pede sua atenção</h2>
              <ul className="mt-2">
                {l.nearLimit.map((c) => (
                  <li key={c.id}><Link href="/demo/limits" className="flex min-h-16 items-center gap-3 border-b border-line py-2">
                    <Icon name="alert" /><span className="flex-1"><strong>{c.name}</strong> em {Math.round((c.spent / c.limit) * 100)}% do limite<span className="block text-sm text-mist">{c.spent < c.limit ? <>Restam <Money amount={c.limit - c.spent} /></> : <>Passou <Money amount={c.spent - c.limit} /></>}</span></span><Icon name="chevron" className="size-5" />
                  </Link></li>
                ))}
                {l.toReview.length > 0 && (
                  <li><Link href="/demo/transactions?view=review" className="flex min-h-16 items-center gap-3 border-b border-line py-2">
                    <Icon name="question" /><span className="flex-1"><strong>{l.toReview.length} {l.toReview.length === 1 ? "transação" : "transações"}</strong> sem categoria<span className="block text-sm text-mist">Leva menos de um minuto</span></span><Icon name="chevron" className="size-5" />
                  </Link></li>
                )}
              </ul>
            </section>
          ) : (
            <p className="flex items-center gap-3 text-lg"><Icon name="check" />Nada pede sua atenção agora.</p>
          )}
          <section aria-labelledby="ritmo">
            <h2 id="ritmo" className="text-2xl font-bold tracking-tight">{l.difference > 0 ? <>Você está <Money amount={l.difference} /> acima do ritmo</> : <>Você está <Money amount={-l.difference} /> abaixo do ritmo</>}</h2>
            <div className="mt-3"><PaceChart points={l.pace} limit={TOTAL_LIMIT} /></div>
          </section>
          <section aria-labelledby="vence">
            <h2 id="vence" className="text-2xl font-bold tracking-tight">Próximos vencimentos</h2>
            <ul className="mt-2">
              {dueDates.map((v) => (
                <li key={v.id} className="flex min-h-14 items-center justify-between gap-4 border-b border-line py-2">
                  <span><strong>{v.name}</strong><span className="block text-sm text-mist">{relativeDate(v.date, TODAY)}{v.countsAsExpense ? "" : ", compras já contadas no limite"}</span></span>
                  <Money amount={v.amount} className="font-bold" />
                </li>
              ))}
            </ul>
          </section>
          <Link href="/demo/recap" className="group flex items-center justify-between gap-4 rounded-[28px] bg-tangerine p-5 text-night shadow-[0_7px_0_var(--color-tangerine-deep)] focus-visible:outline-cream">
            <span><span className="block font-display text-3xl font-extrabold leading-none tracking-tight">Seu novembro está pronto</span><span className="mt-2 block font-semibold">Ver a retrospectiva</span></span>
            <Capybara mood="welcome" className="-mb-5 w-32 shrink-0" />
          </Link>
        </div>
      </div>
    </ScreenStates>
  );
}
