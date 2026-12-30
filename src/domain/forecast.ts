import type { Cents } from "./money.ts";
import { splitInstallments } from "./money.ts";
import { dayInMonth, monthOf, addMonths, shiftMonth, type CivilDate, type Month } from "./dates.ts";
import type { Account, Transaction } from "./types.ts";

type Card = NonNullable<Account["card"]>;

/** Compra até o dia do fechamento entra na fatura que fecha naquele mês. */
export function purchaseDueDate(date: CivilDate, c: Card): CivilDate {
  const closingDate = dayInMonth(monthOf(date), c.closingDay);
  const closingMonth = date <= closingDate ? monthOf(date) : shiftMonth(monthOf(date), 1);
  const dueMonth = c.dueDay > c.closingDay ? closingMonth : shiftMonth(closingMonth, 1);
  return dayInMonth(dueMonth, c.dueDay);
}
export function cardBillsByMonth(ts: Transaction[], accounts: Account[]): Record<Month, Cents> {
  const r: Record<Month, Cents> = {};
  for (const t of ts) {
    const card = accounts.find((c) => c.id === t.accountId)?.card;
    const weight = t.type === "expense" ? t.amount : t.type === "refund" ? -t.amount : 0;
    if (!card || !weight) continue;
    const m = monthOf(purchaseDueDate(t.date, card));
    r[m] = (r[m] ?? 0) + weight;
  }
  return r;
}

export interface ForecastInput {
  today: CivilDate; months: number; balance: Cents;
  monthlyIncome: Cents; monthlyFixedCosts: Cents; subscriptions: Cents;
  variableMean: Cents; variableDeviation: Cents; contributions: Cents;
  remainingBills: Cents; cardBills: Record<Month, Cents>;
}
export interface ForecastPoint { month: Month; balance: Cents; min: Cents; max: Cents; items: { label: string; amount: Cents }[] }

/** Visão de caixa: compras no cartão contam no vencimento da fatura. O primeiro ponto é o fim do mês atual. */
export function forecast(e: ForecastInput): ForecastPoint[] {
  const current = monthOf(e.today);
  const points: ForecastPoint[] = [];
  let balance = e.balance;
  for (let k = 0; k <= e.months; k++) {
    const month = shiftMonth(current, k);
    const cardBill = e.cardBills[month] ?? 0;
    const items = k === 0
      ? [{ label: "Contas até o fim do mês", amount: -e.remainingBills }, { label: "Fatura do cartão", amount: -cardBill }]
      : [
          { label: "Salário", amount: e.monthlyIncome },
          { label: "Contas fixas", amount: -e.monthlyFixedCosts },
          { label: "Assinaturas", amount: -e.subscriptions },
          { label: "Compras já feitas no cartão", amount: -cardBill },
          { label: "Média dos gastos variáveis", amount: -e.variableMean },
          { label: "Aportes nas metas", amount: -e.contributions },
        ];
    balance += items.reduce((s, i) => s + i.amount, 0);
    const margin = Math.round(e.variableDeviation * Math.sqrt(k));
    points.push({ month, balance, min: balance - margin, max: balance + margin, items: items.filter((i) => i.amount !== 0) });
  }
  return points;
}

/** Soma uma compra hipotética às faturas, sem tocar nos dados reais. */
export function simulatePurchase(cardBills: Record<Month, Cents>, total: Cents, installments: number, today: CivilDate, card: Card): Record<Month, Cents> {
  const r = { ...cardBills };
  splitInstallments(total, installments).forEach((v, i) => {
    const m = monthOf(purchaseDueDate(addMonths(today, i), card));
    r[m] = (r[m] ?? 0) + v;
  });
  return r;
}

/** Aporte mensal necessário, arredondado para cima em centavos. */
export function requiredContribution(target: Cents, saved: Cents, today: CivilDate, deadline: Month): Cents {
  const [a1, m1] = monthOf(today).split("-").map(Number) as [number, number];
  const [a2, m2] = deadline.split("-").map(Number) as [number, number];
  const months = Math.max(1, (a2 - a1) * 12 + (m2 - m1));
  return Math.max(0, Math.ceil((target - saved) / months));
}
