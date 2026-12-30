import { parseCents, type Cents } from "./money.ts";
import { isValidDate, dayOf, monthOf, addDays, shiftMonth, type CivilDate } from "./dates.ts";
import { normalizeText } from "./categories.ts";
import type { Account } from "./types.ts";

export interface ParsedEntry {
  type: "expense" | "income";
  amount: Cents;
  description: string;
  date: CivilDate;
  installments: number;
  accountId: string | null;
  /** Havia mais de um número possível. A tela pede para conferir. */
  amountUncertain: boolean;
}
export type ParseResult = { ok: true; entry: ParsedEntry } | { ok: false; missing: "text" | "amount" };

const INCOME_WORDS = new Set(["recebi", "ganhei", "entrou", "salario"]);
const FILLER_WORDS = new Set(["no", "na", "nos", "nas", "de", "do", "da", "em", "com", "por", "pra", "para", "o", "a", "reais", "gastei", "paguei", "comprei"]);

export function parseEntry(text: string, today: CivilDate, accounts: Account[]): ParseResult {
  const tokens = text.trim().replace(/r\$\s*/gi, "R$").split(/\s+/).filter(Boolean);
  if (!tokens.length) return { ok: false, missing: "text" };
  let type: "expense" | "income" = "expense";
  let date = today;
  let installments = 1;
  let installmentAmount: Cents | null = null;
  let accountId: string | null = null;
  const usedTokens = new Set<number>();
  const n = tokens.map(normalizeText);

  for (let i = 0; i < n.length; i++) {
    if (usedTokens.has(i)) continue;
    const t = n[i]!;
    const nextToken = n[i + 1];
    if (INCOME_WORDS.has(t)) {
      type = "income";
      if (t !== "salario") usedTokens.add(i);
    } else if (t === "hoje" || t === "ontem" || t === "anteontem") {
      date = addDays(today, t === "hoje" ? 0 : t === "ontem" ? -1 : -2);
      usedTokens.add(i);
    } else if (t === "dia" && nextToken && /^\d{1,2}$/.test(nextToken)) {
      const d = Number(nextToken);
      const month = d <= dayOf(today) ? monthOf(today) : shiftMonth(monthOf(today), -1);
      const [a, m] = month.split("-").map(Number) as [number, number];
      if (isValidDate(a, m, d)) {
        date = `${month}-${String(d).padStart(2, "0")}`;
        usedTokens.add(i).add(i + 1);
      }
    } else if (/^\d{1,2}\/\d{1,2}(\/\d{4})?$/.test(t)) {
      const [d, m, a] = t.split("/").map(Number) as [number, number, number | undefined];
      const build = (year: number) => `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      let year = a ?? Number(today.slice(0, 4));
      if (a === undefined && build(year) > today) year -= 1;
      if (isValidDate(year, m, d)) {
        date = build(year);
        usedTokens.add(i);
      }
    } else if (/^\d{1,2}x$/.test(t)) {
      const q = Number(t.slice(0, -1));
      if (q >= 1 && q <= 48) {
        installments = q;
        usedTokens.add(i);
        if (n[i - 1] === "em") usedTokens.add(i - 1);
        const target = nextToken === "de" ? i + 2 : -1;
        const v = target > 0 && tokens[target] ? parseCents(tokens[target]) : null;
        if (v) {
          installmentAmount = v;
          usedTokens.add(i + 1).add(target);
        }
      }
    } else if (t === "pix") {
      usedTokens.add(i);
      accountId ??= accounts.find((c) => !c.card)?.id ?? null;
    } else {
      const account = accounts.find((c) => c.aliases.includes(t));
      if (account) {
        accountId = account.id;
        usedTokens.add(i);
        if (n[i - 1] === "no" || n[i - 1] === "na") usedTokens.add(i - 1);
      }
    }
  }

  const candidates = tokens
    .map((t, i) => ({ i, v: usedTokens.has(i) ? null : parseCents(t), strong: /^R\$|[,.]\d{1,2}$/.test(t) }))
    .filter((c): c is { i: number; v: number; strong: boolean } => c.v !== null && c.v > 0);
  let amount = installmentAmount !== null ? installmentAmount * installments : null;
  let amountUncertain = false;
  if (amount === null) {
    const strongOnes = candidates.filter((c) => c.strong);
    const group = strongOnes.length ? strongOnes : candidates;
    const largest = [...group].sort((a, b) => b.v - a.v)[0];
    if (!largest) return { ok: false, missing: "amount" };
    amount = largest.v;
    amountUncertain = group.length > 1;
    usedTokens.add(largest.i);
  }

  const rest = tokens.filter((_, i) => !usedTokens.has(i));
  while (rest.length && FILLER_WORDS.has(normalizeText(rest[0]!))) rest.shift();
  while (rest.length && FILLER_WORDS.has(normalizeText(rest.at(-1)!))) rest.pop();
  const d = rest.join(" ") || (type === "income" ? "Recebimento" : "Gasto sem descrição");
  if (type === "income") installments = 1;
  return {
    ok: true,
    entry: { type, amount, description: d.charAt(0).toUpperCase() + d.slice(1), date, installments, accountId, amountUncertain },
  };
}
