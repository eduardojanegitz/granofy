import type { Cents } from "./money.ts";
import type { CivilDate } from "./dates.ts";

export type TransactionType = "expense" | "income" | "refund" | "transfer" | "card_payment";

export interface Transaction {
  id: string;
  date: CivilDate;
  description: string;
  /** Sempre positivo. O sentido vem do tipo. */
  amount: Cents;
  type: TransactionType;
  categoryId: string | null;
  accountId: string;
  /** Conta fixa do mês: entra no ritmo esperado na data dela, não diluída por dia. */
  fixed?: boolean;
  pending?: boolean;
  installment?: { n: number; total: number };
  reason?: string;
  source: "imported" | "manual";
  queued?: boolean;
}
export interface Account {
  id: string;
  name: string;
  aliases: string[];
  card?: { closingDay: number; dueDay: number };
}
export interface Bill {
  id: string;
  name: string;
  date: CivilDate;
  amount: Cents;
  categoryId: string | null;
  /** Fatura de cartão não é gasto novo: as compras dela já contaram. */
  countsAsExpense: boolean;
}
