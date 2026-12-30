import type { Centavos } from "./dinheiro.ts";
import type { Data } from "./datas.ts";

export type TipoTransacao = "gasto" | "receita" | "estorno" | "transferencia" | "pagamento_fatura";

export interface Transacao {
  id: string;
  data: Data;
  descricao: string;
  /** Sempre positivo. O sentido vem do tipo. */
  valor: Centavos;
  tipo: TipoTransacao;
  categoriaId: string | null;
  contaId: string;
  /** Conta fixa do mês: entra no ritmo esperado na data dela, não diluída por dia. */
  fixa?: boolean;
  pendente?: boolean;
  parcela?: { n: number; total: number };
  motivo?: string;
  origem: "importada" | "manual";
  naFila?: boolean;
}
export interface Conta {
  id: string;
  nome: string;
  apelidos: string[];
  cartao?: { fechamento: number; vencimento: number };
}
export interface ContaAPagar {
  id: string;
  nome: string;
  data: Data;
  valor: Centavos;
  categoriaId: string | null;
  /** Fatura de cartão não é gasto novo: as compras dela já contaram. */
  contaComoGasto: boolean;
}
