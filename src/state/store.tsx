"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { BILLS, CATEGORIES, ACCOUNTS, TODAY, TOTAL_LIMIT, GOALS, RECURRING, CURRENT_BALANCE, TRANSACTIONS, CALM_TRANSACTIONS, type Category, type Goal } from "@/data/demo";
import { merchantKey, type Rule } from "@/domain/categories";
import { dayOf, monthOf, addMonths } from "@/domain/dates";
import { splitInstallments } from "@/domain/money";
import type { ParsedEntry } from "@/domain/quick-entry";
import { calculateAllowance, calculatePace, spentInMonth, limitLevel } from "@/domain/limits";
import { cardBillsByMonth, type ForecastInput } from "@/domain/forecast";
import type { Bill, Transaction } from "@/domain/types";
import type { Mood } from "@/ui/Capybara";

export type DemoState = "attention" | "calm" | "empty" | "loading" | "error" | "offline";
export type Scope = "this" | "similar" | "future";
interface Notice { text: string; undo?: () => void; key: number }

function useStoreValue(initialHidden: boolean) {
  const [demoState, setDemoState] = useState<DemoState>("attention");
  const [transactions, setTransactions] = useState<Transaction[]>(TRANSACTIONS);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [goals, setGoals] = useState<Goal[]>(GOALS);
  const [rules, setRules] = useState<Rule[]>([]);
  const [corrections, setCorrections] = useState<Record<string, string>>({});
  const [hidden, setHidden] = useState(initialHidden);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const seq = useRef(0);

  const empty = demoState === "empty";
  const notify = useCallback((text: string, undo?: () => void) => setNotice({ text, undo, key: ++seq.current }), []);
  const celebrate = useCallback(() => {
    clearTimeout(timer.current);
    setIsCelebrating(true);
    timer.current = setTimeout(() => setIsCelebrating(false), 2600);
  }, []);

  const changeDemoState = (s: DemoState) => {
    setTransactions((current) => {
      const manualOnes = demoState === "empty" || s === "empty" ? [] : current.filter((t) => t.source === "manual").map((t) => (s === "offline" ? t : { ...t, queued: false }));
      return s === "empty" ? [] : [...manualOnes, ...(s === "calm" ? CALM_TRANSACTIONS : TRANSACTIONS)];
    });
    setGoals(s === "empty" ? [] : GOALS);
    setCategories(CATEGORIES);
    setRules([]);
    setCorrections({});
    setDemoState(s);
  };

  const addEntry = (i: ParsedEntry & { categoryId: string | null; reason: string; accountId: string }) => {
    const base = `m${++seq.current}`;
    const created = splitInstallments(i.amount, i.installments).map((amount, k): Transaction => ({
      id: `${base}-${k}`, date: addMonths(i.date, k), description: i.description, amount, type: i.type, categoryId: i.type === "expense" ? i.categoryId : null,
      accountId: i.accountId, reason: i.reason, source: "manual", queued: demoState === "offline",
      installment: i.installments > 1 ? { n: k + 1, total: i.installments } : undefined,
    }));
    setTransactions((ts) => [...created, ...ts]);
    if (empty) setDemoState("calm");
    const name = i.type === "expense" ? "Gasto salvo" : "Recebimento salvo";
    notify(demoState === "offline" ? `${name} no aparelho. Envia quando a conexão voltar.` : name, () => setTransactions((ts) => ts.filter((t) => !t.id.startsWith(`${base}-`))));
  };

  const recategorize = (target: Transaction, categoryId: string, scope: Scope) => {
    const key = merchantKey(target.description);
    const before = { transactions, rules, corrections };
    const matches = (t: Transaction) => t.id === target.id || (scope !== "this" && merchantKey(t.description) === key);
    const created = transactions.map((t) => (matches(t) ? { ...t, categoryId, reason: scope === "future" ? `Sua regra: contém "${target.description}"` : "Você escolheu esta categoria" } : t));
    setTransactions(created);
    if (scope === "future") setRules((r) => [...r.filter((x) => x.contains !== target.description), { contains: target.description, categoryId }]);
    if (scope === "similar") setCorrections((c) => ({ ...c, [key]: categoryId }));
    const n = transactions.filter(matches).length;
    notify(n > 1 ? `${n} transações atualizadas` : "Categoria atualizada", () => {
      setTransactions(before.transactions);
      setRules(before.rules);
      setCorrections(before.corrections);
    });
    if (transactions.some(needsReview) && !created.some(needsReview)) celebrate();
  };

  const derived = useMemo(() => {
    const month = monthOf(TODAY);
    const bills: Bill[] = empty ? [] : BILLS;
    const pastTransactions = transactions.filter((t) => t.date <= TODAY);
    const allowance = calculateAllowance(transactions, bills, TOTAL_LIMIT, TODAY);
    const pace = calculatePace(transactions, bills, TOTAL_LIMIT, TODAY);
    const cardBills = cardBillsByMonth(transactions, ACCOUNTS);
    const byCategory = categories.map((c) => {
      const spent = spentInMonth(transactions, month, c.id);
      return { ...c, spent, level: limitLevel(spent, c.limit) };
    });
    const manualAdjustment = transactions.filter((t) => t.source === "manual" && t.accountId === "checking" && t.date <= TODAY)
      .reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
    const input: ForecastInput = {
      today: TODAY, months: 12, balance: CURRENT_BALANCE + manualAdjustment, monthlyIncome: RECURRING.income, monthlyFixedCosts: RECURRING.fixedCosts,
      subscriptions: RECURRING.subscriptions, variableMean: RECURRING.variableMean, variableDeviation: RECURRING.variableDeviation,
      contributions: goals.reduce((s, m) => s + m.contribution, 0), remainingBills: bills.reduce((s, c) => s + c.amount, 0), cardBills,
    };
    const point = pace[dayOf(TODAY) - 1]!;
    const toReview = transactions.filter((t) => t.date <= TODAY && needsReview(t));
    const nearLimit = byCategory.filter((c) => c.level !== "free");
    const difference = (point.actual ?? 0) - point.expected;
    return { bills, pastTransactions, allowance, pace, cardBills, byCategory, input, toReview, nearLimit, difference, currentCardBill: cardBills[month] ?? 0 };
  }, [transactions, categories, goals, empty]);

  const mood: Mood = isCelebrating ? "celebrating" : empty ? "welcome" : demoState === "offline" ? "sleeping"
    : demoState === "loading" || demoState === "error" ? "thinking"
    : derived.nearLimit.length || derived.allowance.allowance <= 0 || derived.difference > TOTAL_LIMIT * 0.05 ? "watchful" : "calm";

  return {
    ...derived, mood, demoState, changeDemoState, empty, transactions, categories, setCategories, goals, setGoals, rules, setRules, corrections,
    hidden, setHidden, notice, setNotice, notify, celebrate, isAdding, setIsAdding, demoOpen, setDemoOpen, addEntry, recategorize,
  };
}
export const needsReview = (t: Transaction) => t.type === "expense" && t.categoryId === null;

const StoreContext = createContext<ReturnType<typeof useStoreValue> | null>(null);
export function StoreProvider({ children, initialHidden = false }: { children: ReactNode; initialHidden?: boolean }) {
  return <StoreContext.Provider value={useStoreValue(initialHidden)}>{children}</StoreContext.Provider>;
}
export function useStore() {
  const v = useContext(StoreContext);
  if (!v) throw new Error("useStore fora do StoreProvider");
  return v;
}
