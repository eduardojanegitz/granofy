/** Dados fictícios. A data de "hoje" é fixa para o protótipo dar sempre o mesmo resultado. */
import { addMonths, type CivilDate } from "@/domain/dates";
import type { Account, Bill, TransactionType, Transaction } from "@/domain/types";

export const TODAY: CivilDate = "2026-12-18";
export const RECAP_MONTH = "2026-11";

export interface Category { id: string; name: string; color: string; icon: string; limit: number }
export const CATEGORIES: Category[] = [
  { id: "housing", name: "Moradia", color: "#8FB0FF", icon: "house", limit: 230000 },
  { id: "groceries", name: "Mercado", color: "#FFD36B", icon: "basket", limit: 90000 },
  { id: "restaurants", name: "Restaurantes", color: "#FFA8CC", icon: "cutlery", limit: 45000 },
  { id: "transport", name: "Transporte", color: "#7FD6F5", icon: "car", limit: 30000 },
  { id: "shopping", name: "Compras", color: "#C9A6FF", icon: "bag", limit: 35000 },
  { id: "health", name: "Saúde", color: "#E3C7A0", icon: "heart", limit: 20000 },
  { id: "leisure", name: "Lazer", color: "#A9B8FF", icon: "ticket", limit: 20000 },
  { id: "subscriptions", name: "Assinaturas", color: "#E2A6F0", icon: "repeat", limit: 9000 },
];
export const TOTAL_LIMIT = 440000;

export const ACCOUNTS: Account[] = [
  { id: "checking", name: "Conta corrente", aliases: ["conta", "corrente", "debito"] },
  { id: "nubank", name: "Cartão Nubank", aliases: ["nubank", "nu", "cartao", "credito"], card: { closingDay: 19, dueDay: 26 } },
];
export const CURRENT_BALANCE = 387000;

type Row = [CivilDate, string, number, string | null, ("c" | "n")?, TransactionType?, boolean?];
const ROWS: Row[] = [
  ["2026-12-17", "Lanchonete da Praça", 5290, "restaurants"],
  ["2026-12-17", "MP*LOJA CENTRO 7", 3550, null],
  ["2026-12-16", "Hortifruti Vila Nova", 7840, "groceries"],
  ["2026-12-16", "PAG*JM SERVICOS", 6400, null],
  ["2026-12-15", "Posto Avenida", 12000, "transport"],
  ["2026-12-15", "Estorno Camiseta", 4990, "shopping", "n", "refund"],
  ["2026-12-14", "Presente de aniversário", 13990, "shopping"],
  ["2026-12-13", "Cinema do shopping", 5600, "leisure"],
  ["2026-12-13", "Pizzaria do Bairro", 8870, "restaurants"],
  ["2026-12-12", "Supermercado Bom Preço", 18792, "groceries"],
  ["2026-12-12", "Corrida de aplicativo", 1980, "transport"],
  ["2026-12-11", "Delivery Sabor Caseiro", 6180, "restaurants"],
  ["2026-12-11", "Assinatura de música", 2390, "subscriptions"],
  ["2026-12-10", "Conta de energia", 14237, "housing", "c", "expense", true],
  ["2026-12-09", "Restaurante Dona Lúcia", 4550, "restaurants"],
  ["2026-12-08", "Streaming de filmes", 4490, "subscriptions"],
  ["2026-12-08", "Corrida de aplicativo", 3120, "transport"],
  ["2026-12-07", "Padaria Pão Dourado", 9615, "groceries"],
  ["2026-12-06", "Pizzaria do Bairro", 9200, "restaurants"],
  ["2026-12-05", "Aluguel", 165000, "housing", "c", "expense", true],
  ["2026-12-05", "Salário", 540000, null, "c", "income"],
  ["2026-12-05", "Transferência para a poupança", 80000, null, "c", "transfer"],
  ["2026-12-04", "Corrida de aplicativo", 2490, "transport"],
  ["2026-12-03", "Café da Esquina", 3890, "restaurants"],
  ["2026-12-02", "Supermercado Bom Preço", 21438, "groceries"],
  ["2026-11-29", "Pizzaria do Bairro", 8450, "restaurants"],
  ["2026-11-28", "Supermercado Bom Preço", 23160, "groceries"],
  ["2026-11-27", "Livraria Capítulo Um", 7980, "leisure"],
  ["2026-11-26", "Pagamento da fatura", 148230, null, "c", "card_payment"],
  ["2026-11-25", "Farmácia Central", 6430, "health"],
  ["2026-11-23", "Internet", 10990, "housing", "c", "expense", true],
  ["2026-11-22", "Restaurante Dona Lúcia", 7600, "restaurants"],
  ["2026-11-22", "Academia", 9990, "health", "c", "expense", true],
  ["2026-11-20", "Hortifruti Vila Nova", 8215, "groceries"],
  ["2026-11-18", "Posto Avenida", 11500, "transport"],
  ["2026-11-16", "PAG*JM SERVICOS", 6400, null],
  ["2026-11-15", "Show no parque", 9000, "leisure"],
  ["2026-11-14", "Supermercado Bom Preço", 20480, "groceries"],
  ["2026-11-13", "Delivery Sabor Caseiro", 5870, "restaurants"],
  ["2026-11-11", "Assinatura de música", 2390, "subscriptions"],
  ["2026-11-10", "Conta de energia", 13120, "housing", "c", "expense", true],
  ["2026-11-08", "Streaming de filmes", 4490, "subscriptions"],
  ["2026-11-07", "Padaria Pão Dourado", 7730, "groceries"],
  ["2026-11-05", "Aluguel", 165000, "housing", "c", "expense", true],
  ["2026-11-05", "Salário", 540000, null, "c", "income"],
  ["2026-11-03", "Corrida de aplicativo", 2870, "transport"],
  ["2026-11-02", "Supermercado Bom Preço", 19890, "groceries"],
];

const headphoneInstallments: Transaction[] = Array.from({ length: 9 }, (_, i) => ({
  id: `fone-${i + 2}`, date: addMonths("2026-10-06", i + 1), description: "Fone de ouvido", amount: 5990, type: "expense", categoryId: "shopping",
  accountId: "nubank", installment: { n: i + 2, total: 10 }, reason: "Parcela de uma compra que você já classificou", source: "imported",
}));

export const TRANSACTIONS: Transaction[] = [
  ...ROWS.map(([date, description, amount, categoryId, account = "n", type = "expense", fixed], i): Transaction => ({
    id: `t${i}`, date, description, amount, categoryId, type, fixed, accountId: account === "c" ? "checking" : "nubank", source: "imported",
    pending: i === 0,
    reason: categoryId ? "Regra padrão pelo nome do estabelecimento" : type === "expense" ? "Nenhuma regra reconheceu esta descrição" : undefined,
  })),
  ...headphoneInstallments,
];

/** Mesmo mês, com menos gasto variável, para mostrar a capivara tranquila. */
export const CALM_TRANSACTIONS = TRANSACTIONS.filter((t) => !["t0", "t1", "t3", "t8", "t9", "t11", "t18"].includes(t.id));

export const BILLS: Bill[] = [
  { id: "internet", name: "Internet", date: "2026-12-20", amount: 10990, categoryId: "housing", countsAsExpense: true },
  { id: "gym", name: "Academia", date: "2026-12-22", amount: 9990, categoryId: "health", countsAsExpense: true },
  { id: "phone", name: "Plano de celular", date: "2026-12-23", amount: 5490, categoryId: null, countsAsExpense: true },
];

export const RECURRING = { income: 540000, fixedCosts: 165000 + 14237 + 10990 + 9990 + 5490, subscriptions: 6880, variableMean: 185000, variableDeviation: 32000, monthsOfHistory: 2 };

export interface Goal { id: string; name: string; target: number; saved: number; deadline: string; contribution: number }
export const GOALS: Goal[] = [
  { id: "emergency", name: "Reserva de emergência", target: 1200000, saved: 660000, deadline: "2027-12", contribution: 45000 },
  { id: "beach", name: "Férias na praia", target: 320000, saved: 110000, deadline: "2027-06", contribution: 35000 },
];
