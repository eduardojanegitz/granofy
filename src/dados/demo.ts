/** Dados fictícios. A data de "hoje" é fixa para o protótipo dar sempre o mesmo resultado. */
import { somarMeses, type Data } from "@/domain/datas";
import type { Conta, ContaAPagar, TipoTransacao, Transacao } from "@/domain/tipos";

export const HOJE: Data = "2026-12-18";
export const MES_RETRO = "2026-11";

export interface Categoria { id: string; nome: string; cor: string; icone: string; limite: number }
export const CATEGORIAS: Categoria[] = [
  { id: "moradia", nome: "Moradia", cor: "#8FB0FF", icone: "casa", limite: 230000 },
  { id: "mercado", nome: "Mercado", cor: "#FFD36B", icone: "cesta", limite: 90000 },
  { id: "restaurantes", nome: "Restaurantes", cor: "#FFA8CC", icone: "talher", limite: 45000 },
  { id: "transporte", nome: "Transporte", cor: "#7FD6F5", icone: "carro", limite: 30000 },
  { id: "compras", nome: "Compras", cor: "#C9A6FF", icone: "sacola", limite: 35000 },
  { id: "saude", nome: "Saúde", cor: "#E3C7A0", icone: "coracao", limite: 20000 },
  { id: "lazer", nome: "Lazer", cor: "#A9B8FF", icone: "ingresso", limite: 20000 },
  { id: "assinaturas", nome: "Assinaturas", cor: "#E2A6F0", icone: "repetir", limite: 9000 },
];
export const LIMITE_GERAL = 440000;

export const CONTAS: Conta[] = [
  { id: "corrente", nome: "Conta corrente", apelidos: ["conta", "corrente", "debito"] },
  { id: "nubank", nome: "Cartão Nubank", apelidos: ["nubank", "nu", "cartao", "credito"], cartao: { fechamento: 19, vencimento: 26 } },
];
export const SALDO_ATUAL = 387000;

type Linha = [Data, string, number, string | null, ("c" | "n")?, TipoTransacao?, boolean?];
const LINHAS: Linha[] = [
  ["2026-12-17", "Lanchonete da Praça", 5290, "restaurantes"],
  ["2026-12-17", "MP*LOJA CENTRO 7", 3550, null],
  ["2026-12-16", "Hortifruti Vila Nova", 7840, "mercado"],
  ["2026-12-16", "PAG*JM SERVICOS", 6400, null],
  ["2026-12-15", "Posto Avenida", 12000, "transporte"],
  ["2026-12-15", "Estorno Camiseta", 4990, "compras", "n", "estorno"],
  ["2026-12-14", "Presente de aniversário", 13990, "compras"],
  ["2026-12-13", "Cinema do shopping", 5600, "lazer"],
  ["2026-12-13", "Pizzaria do Bairro", 8870, "restaurantes"],
  ["2026-12-12", "Supermercado Bom Preço", 18792, "mercado"],
  ["2026-12-12", "Corrida de aplicativo", 1980, "transporte"],
  ["2026-12-11", "Delivery Sabor Caseiro", 6180, "restaurantes"],
  ["2026-12-11", "Assinatura de música", 2390, "assinaturas"],
  ["2026-12-10", "Conta de energia", 14237, "moradia", "c", "gasto", true],
  ["2026-12-09", "Restaurante Dona Lúcia", 4550, "restaurantes"],
  ["2026-12-08", "Streaming de filmes", 4490, "assinaturas"],
  ["2026-12-08", "Corrida de aplicativo", 3120, "transporte"],
  ["2026-12-07", "Padaria Pão Dourado", 9615, "mercado"],
  ["2026-12-06", "Pizzaria do Bairro", 9200, "restaurantes"],
  ["2026-12-05", "Aluguel", 165000, "moradia", "c", "gasto", true],
  ["2026-12-05", "Salário", 540000, null, "c", "receita"],
  ["2026-12-05", "Transferência para a poupança", 80000, null, "c", "transferencia"],
  ["2026-12-04", "Corrida de aplicativo", 2490, "transporte"],
  ["2026-12-03", "Café da Esquina", 3890, "restaurantes"],
  ["2026-12-02", "Supermercado Bom Preço", 21438, "mercado"],
  ["2026-11-29", "Pizzaria do Bairro", 8450, "restaurantes"],
  ["2026-11-28", "Supermercado Bom Preço", 23160, "mercado"],
  ["2026-11-27", "Livraria Capítulo Um", 7980, "lazer"],
  ["2026-11-26", "Pagamento da fatura", 148230, null, "c", "pagamento_fatura"],
  ["2026-11-25", "Farmácia Central", 6430, "saude"],
  ["2026-11-23", "Internet", 10990, "moradia", "c", "gasto", true],
  ["2026-11-22", "Restaurante Dona Lúcia", 7600, "restaurantes"],
  ["2026-11-22", "Academia", 9990, "saude", "c", "gasto", true],
  ["2026-11-20", "Hortifruti Vila Nova", 8215, "mercado"],
  ["2026-11-18", "Posto Avenida", 11500, "transporte"],
  ["2026-11-16", "PAG*JM SERVICOS", 6400, null],
  ["2026-11-15", "Show no parque", 9000, "lazer"],
  ["2026-11-14", "Supermercado Bom Preço", 20480, "mercado"],
  ["2026-11-13", "Delivery Sabor Caseiro", 5870, "restaurantes"],
  ["2026-11-11", "Assinatura de música", 2390, "assinaturas"],
  ["2026-11-10", "Conta de energia", 13120, "moradia", "c", "gasto", true],
  ["2026-11-08", "Streaming de filmes", 4490, "assinaturas"],
  ["2026-11-07", "Padaria Pão Dourado", 7730, "mercado"],
  ["2026-11-05", "Aluguel", 165000, "moradia", "c", "gasto", true],
  ["2026-11-05", "Salário", 540000, null, "c", "receita"],
  ["2026-11-03", "Corrida de aplicativo", 2870, "transporte"],
  ["2026-11-02", "Supermercado Bom Preço", 19890, "mercado"],
];

const parcelasDoFone: Transacao[] = Array.from({ length: 9 }, (_, i) => ({
  id: `fone-${i + 2}`, data: somarMeses("2026-10-06", i + 1), descricao: "Fone de ouvido", valor: 5990, tipo: "gasto", categoriaId: "compras",
  contaId: "nubank", parcela: { n: i + 2, total: 10 }, motivo: "Parcela de uma compra que você já classificou", origem: "importada",
}));

export const TRANSACOES: Transacao[] = [
  ...LINHAS.map(([data, descricao, valor, categoriaId, conta = "n", tipo = "gasto", fixa], i): Transacao => ({
    id: `t${i}`, data, descricao, valor, categoriaId, tipo, fixa, contaId: conta === "c" ? "corrente" : "nubank", origem: "importada",
    pendente: i === 0,
    motivo: categoriaId ? "Regra padrão pelo nome do estabelecimento" : tipo === "gasto" ? "Nenhuma regra reconheceu esta descrição" : undefined,
  })),
  ...parcelasDoFone,
];

/** Mesmo mês, com menos gasto variável, para mostrar a capivara tranquila. */
export const TRANSACOES_CALMAS = TRANSACOES.filter((t) => !["t0", "t1", "t3", "t8", "t9", "t11", "t18"].includes(t.id));

export const A_PAGAR: ContaAPagar[] = [
  { id: "internet", nome: "Internet", data: "2026-12-20", valor: 10990, categoriaId: "moradia", contaComoGasto: true },
  { id: "academia", nome: "Academia", data: "2026-12-22", valor: 9990, categoriaId: "saude", contaComoGasto: true },
  { id: "celular", nome: "Plano de celular", data: "2026-12-23", valor: 5490, categoriaId: null, contaComoGasto: true },
];

export const RECORRENTES = { receita: 540000, fixas: 165000 + 14237 + 10990 + 9990 + 5490, assinaturas: 6880, variavelMedia: 185000, variavelDesvio: 32000, mesesDeHistorico: 2 };

export interface Meta { id: string; nome: string; alvo: number; guardado: number; prazo: string; aporte: number }
export const METAS: Meta[] = [
  { id: "reserva", nome: "Reserva de emergência", alvo: 1200000, guardado: 660000, prazo: "2027-12", aporte: 45000 },
  { id: "praia", nome: "Férias na praia", alvo: 320000, guardado: 110000, prazo: "2027-06", aporte: 35000 },
];
