import { test } from "vitest";
import assert from "node:assert/strict";
import { splitInstallments, formatBRL, parseCents } from "./money.ts";
import { addMonths } from "./dates.ts";
import { categorize } from "./categories.ts";
import { parseEntry } from "./quick-entry.ts";
import { calculateAllowance, calculatePace, spentInMonth, limitLevel, projectMonthEnd } from "./limits.ts";
import { requiredContribution, cardBillsByMonth, forecast, simulatePurchase, purchaseDueDate } from "./forecast.ts";
import type { Account, Bill, Transaction } from "./types.ts";

const TODAY = "2026-12-18";
const accounts: Account[] = [
  { id: "conta", name: "Conta", aliases: ["conta"] },
  { id: "nu", name: "Nubank", aliases: ["nubank"], card: { closingDay: 19, dueDay: 26 } },
];
const tx = (p: Partial<Transaction>): Transaction => ({
  id: "x", date: "2026-12-10", description: "x", amount: 1000, type: "expense", categoryId: "groceries", accountId: "nu", source: "imported", ...p,
});
const parse = (s: string) => {
  const r = parseEntry(s, TODAY, accounts);
  assert.ok(r.ok, `não entendeu: ${s}`);
  return r.entry;
};

test("dinheiro: lê e formata em centavos", () => {
  assert.equal(parseCents("32,90"), 3290);
  assert.equal(parseCents("32,9"), 3290);
  assert.equal(parseCents("32.90"), 3290);
  assert.equal(parseCents("1.234,56"), 123456);
  assert.equal(parseCents("1.234"), 123400);
  assert.equal(parseCents("abc"), null);
  assert.equal(formatBRL(-123456), "-R$\u00a01.234,56");
});
test("parcelas: sobra vai para a primeira e a soma fecha", () => {
  assert.deepEqual(splitInstallments(10000, 3), [3334, 3333, 3333]);
  for (let n = 1; n <= 24; n++) assert.equal(splitInstallments(99999, n).reduce((a, b) => a + b), 99999);
});
test("datas: meses curtos e bissexto", () => {
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonths("2027-01-31", 2), "2027-03-31");
  assert.equal(addMonths("2027-12-31", 2), "2028-02-29");
});
test("lançamento: exemplos do documento", () => {
  assert.deepEqual([parse("45 mercado").amount, parse("45 mercado").description], [4500, "Mercado"]);
  const u = parse("ontem 32,90 uber");
  assert.deepEqual([u.amount, u.date, u.description], [3290, "2026-12-17", "Uber"]);
  const t = parse("tênis 600 em 6x nubank");
  assert.deepEqual([t.amount, t.installments, t.accountId, t.description], [60000, 6, "nu", "Tênis"]);
  const r = parse("recebi 200 pix");
  assert.deepEqual([r.type, r.amount, r.accountId], ["income", 20000, "conta"]);
});
test("lançamento: casos de borda", () => {
  assert.equal(parse("geladeira 10x de 250").amount, 250000);
  assert.equal(parse("R$ 1.250,00 aluguel dia 5").date, "2026-12-05");
  assert.equal(parse("30 farmácia 25/12").date, "2025-12-25");
  const p = parse("2 pizzas 80");
  assert.deepEqual([p.amount, p.amountUncertain], [8000, true]);
  assert.deepEqual(parseEntry("mercado", TODAY, accounts), { ok: false, missing: "amount" });
  assert.deepEqual(parseEntry("  ", TODAY, accounts), { ok: false, missing: "text" });
});
test("categorias: ordem de decisão", () => {
  assert.equal(categorize("Uber viagem").categoryId, "transport");
  assert.equal(categorize("Uber viagem", [], { "uber viagem": "leisure" }).categoryId, "leisure");
  assert.equal(categorize("Uber viagem", [{ contains: "uber", categoryId: "shopping" }], { "uber viagem": "leisure" }).categoryId, "shopping");
  assert.equal(categorize("PAG*XPTO").categoryId, null);
});
test("limites: transferência e fatura não são gasto; estorno reduz a categoria", () => {
  const ts = [tx({ amount: 5000 }), tx({ type: "refund", amount: 2000 }), tx({ type: "transfer", amount: 9999 }),
    tx({ type: "card_payment", amount: 9999 }), tx({ type: "income", amount: 9999 }), tx({ date: "2027-01-10", amount: 700 })];
  assert.equal(spentInMonth(ts, "2026-12", "groceries"), 3000);
  assert.equal(spentInMonth(ts, "2027-01"), 700);
});
test("limites: folga desconta contas a vencer, mas não a fatura", () => {
  const cs: Bill[] = [
    { id: "a", name: "Internet", date: "2026-12-20", amount: 10000, categoryId: "housing", countsAsExpense: true },
    { id: "b", name: "Fatura", date: "2026-12-26", amount: 50000, categoryId: null, countsAsExpense: false },
  ];
  const f = calculateAllowance([tx({ amount: 60000 })], cs, 100000, TODAY);
  assert.deepEqual([f.allowance, f.days, f.perDay], [30000, 14, 2142]);
  assert.equal(calculateAllowance([tx({ amount: 200000 })], cs, 100000, TODAY).perDay, 0);
});
test("limites: avisos em 80% e 100%", () => {
  assert.deepEqual([7999, 8000, 9999, 10000].map((g) => limitLevel(g, 10000)), ["free", "near", "near", "reached"]);
});
test("limites: projeção não multiplica conta fixa", () => {
  const ts = [tx({ amount: 100000, fixed: true }), tx({ amount: 1800 })];
  assert.equal(projectMonthEnd(ts, [], TODAY, "groceries"), 103100);
});
test("ritmo: termina no limite", () => {
  const r = calculatePace([tx({ amount: 30000, fixed: true })], [], 100000, TODAY);
  assert.equal(r.at(-1)?.expected, 100000);
  assert.equal(r[17]?.actual, 30000);
  assert.equal(r[18]?.actual, null);
});
test("cartão: vencimento conforme fechamento, inclusive virada e mês curto", () => {
  const c = { closingDay: 19, dueDay: 26 };
  assert.equal(purchaseDueDate("2026-12-19", c), "2026-12-26");
  assert.equal(purchaseDueDate("2026-12-20", c), "2027-01-26");
  assert.equal(purchaseDueDate("2027-02-28", { closingDay: 31, dueDay: 7 }), "2027-03-07");
  assert.deepEqual(cardBillsByMonth([tx({ amount: 500 }), tx({ type: "refund", amount: 200 }), tx({ accountId: "conta" })], accounts), { "2026-12": 300 });
});
test("previsão: confere com conta feita à mão", () => {
  const e = { today: TODAY, months: 2, balance: 100000, monthlyIncome: 50000, monthlyFixedCosts: 20000, subscriptions: 1000, variableMean: 15000,
    variableDeviation: 1000, contributions: 4000, remainingBills: 5000, cardBills: { "2026-12": 30000, "2027-01": 2000 } };
  const p = forecast(e);
  // dez: 1000-50-300=650; jan: +500-200-10-20-150-40=+80; fev: +100
  assert.deepEqual(p.map((x) => x.balance), [65000, 73000, 83000]);
  assert.deepEqual([p[1]!.min, p[1]!.max], [72000, 74000]);
  const f = simulatePurchase(e.cardBills, 10000, 3, TODAY, { closingDay: 19, dueDay: 26 });
  assert.deepEqual(f, { "2026-12": 33334, "2027-01": 5333, "2027-02": 3333 });
  assert.equal(e.cardBills["2026-12"], 30000);
});
test("metas: aporte arredonda para cima", () => {
  assert.equal(requiredContribution(10000, 0, TODAY, "2027-03"), 3334);
  assert.equal(requiredContribution(100, 500, TODAY, "2027-03"), 0);
});
