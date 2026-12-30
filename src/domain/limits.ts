import type { Cents } from "./money.ts";
import { dayOf, daysInMonth, monthOf, type CivilDate, type Month } from "./dates.ts";
import type { Bill, Transaction } from "./types.ts";

/** Só gasto e estorno contam. Transferência, receita e pagamento de fatura não. */
export const limitWeight = (t: Transaction): Cents =>
  t.type === "expense" ? t.amount : t.type === "refund" ? -t.amount : 0;

export function spentInMonth(ts: Transaction[], month: Month, categoryId?: string | null): Cents {
  return ts.reduce(
    (s, t) => (monthOf(t.date) === month && (categoryId === undefined || t.categoryId === categoryId) ? s + limitWeight(t) : s), 0);
}
const upcomingBills = (bills: Bill[], today: CivilDate) =>
  bills.filter((c) => c.countsAsExpense && c.date >= today && monthOf(c.date) === monthOf(today));

export interface Allowance { limit: Cents; spent: Cents; commitments: Cents; allowance: Cents; perDay: Cents; days: number }
/** Folga = limite do mês - já gasto - contas confirmadas que ainda vão vencer. */
export function calculateAllowance(ts: Transaction[], bills: Bill[], limit: Cents, today: CivilDate): Allowance {
  const spent = spentInMonth(ts, monthOf(today));
  const commitments = upcomingBills(bills, today).reduce((s, c) => s + c.amount, 0);
  const allowance = limit - spent - commitments;
  const days = daysInMonth(monthOf(today)) - dayOf(today) + 1;
  return { limit, spent, commitments, allowance, days, perDay: allowance > 0 ? Math.floor(allowance / days) : 0 };
}

export type LimitLevel = "free" | "near" | "reached";
export const limitLevel = (spent: Cents, limit: Cents): LimitLevel =>
  spent >= limit ? "reached" : spent * 100 >= limit * 80 ? "near" : "free";

/** Fixas entram pelo valor real; só o gasto variável é projetado pelo ritmo. */
export function projectMonthEnd(ts: Transaction[], bills: Bill[], today: CivilDate, categoryId: string): Cents {
  const inMonth = ts.filter((t) => monthOf(t.date) === monthOf(today) && t.categoryId === categoryId);
  const fixedTotal = inMonth.filter((t) => t.fixed || t.installment).reduce((s, t) => s + limitWeight(t), 0);
  const variableTotal = inMonth.filter((t) => !t.fixed && !t.installment).reduce((s, t) => s + limitWeight(t), 0);
  const upcoming = upcomingBills(bills, today).filter((c) => c.categoryId === categoryId).reduce((s, c) => s + c.amount, 0);
  return fixedTotal + upcoming + Math.round((Math.max(0, variableTotal) * daysInMonth(monthOf(today))) / dayOf(today));
}

export interface PacePoint { day: number; expected: Cents; actual: Cents | null }
/** Esperado: fixas na data delas e o restante do limite distribuído por dia. */
export function calculatePace(ts: Transaction[], bills: Bill[], limit: Cents, today: CivilDate): PacePoint[] {
  const month = monthOf(today);
  const total = daysInMonth(month);
  const inMonth = ts.filter((t) => monthOf(t.date) === month);
  const fixedCosts = [
    ...inMonth.filter((t) => t.fixed).map((t) => ({ day: dayOf(t.date), amount: limitWeight(t) })),
    ...upcomingBills(bills, today).map((c) => ({ day: dayOf(c.date), amount: c.amount })),
  ];
  const free = Math.max(0, limit - fixedCosts.reduce((s, f) => s + f.amount, 0));
  return Array.from({ length: total }, (_, i) => {
    const day = i + 1;
    return {
      day,
      expected: fixedCosts.filter((f) => f.day <= day).reduce((s, f) => s + f.amount, 0) + Math.round((free * day) / total),
      actual: day <= dayOf(today) ? inMonth.filter((t) => dayOf(t.date) <= day).reduce((s, t) => s + limitWeight(t), 0) : null,
    };
  });
}
