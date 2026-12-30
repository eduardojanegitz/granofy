import type { Centavos } from "./dinheiro.ts";
import { diaDe, diasNoMes, mesDe, type Data, type Mes } from "./datas.ts";
import type { ContaAPagar, Transacao } from "./tipos.ts";

/** Só gasto e estorno contam. Transferência, receita e pagamento de fatura não. */
export const pesoNoLimite = (t: Transacao): Centavos =>
  t.tipo === "gasto" ? t.valor : t.tipo === "estorno" ? -t.valor : 0;

export function gastoNoMes(ts: Transacao[], mes: Mes, categoriaId?: string | null): Centavos {
  return ts.reduce(
    (s, t) => (mesDe(t.data) === mes && (categoriaId === undefined || t.categoriaId === categoriaId) ? s + pesoNoLimite(t) : s), 0);
}
const aVencer = (contas: ContaAPagar[], hoje: Data) =>
  contas.filter((c) => c.contaComoGasto && c.data >= hoje && mesDe(c.data) === mesDe(hoje));

export interface Folga { limite: Centavos; gasto: Centavos; compromissos: Centavos; folga: Centavos; porDia: Centavos; dias: number }
/** Folga = limite do mês - já gasto - contas confirmadas que ainda vão vencer. */
export function calcularFolga(ts: Transacao[], contas: ContaAPagar[], limite: Centavos, hoje: Data): Folga {
  const gasto = gastoNoMes(ts, mesDe(hoje));
  const compromissos = aVencer(contas, hoje).reduce((s, c) => s + c.valor, 0);
  const folga = limite - gasto - compromissos;
  const dias = diasNoMes(mesDe(hoje)) - diaDe(hoje) + 1;
  return { limite, gasto, compromissos, folga, dias, porDia: folga > 0 ? Math.floor(folga / dias) : 0 };
}

export type Nivel = "livre" | "perto" | "atingido";
export const nivelDoLimite = (gasto: Centavos, limite: Centavos): Nivel =>
  gasto >= limite ? "atingido" : gasto * 100 >= limite * 80 ? "perto" : "livre";

/** Fixas entram pelo valor real; só o gasto variável é projetado pelo ritmo. */
export function projetarFechamento(ts: Transacao[], contas: ContaAPagar[], hoje: Data, categoriaId: string): Centavos {
  const doMes = ts.filter((t) => mesDe(t.data) === mesDe(hoje) && t.categoriaId === categoriaId);
  const fixo = doMes.filter((t) => t.fixa || t.parcela).reduce((s, t) => s + pesoNoLimite(t), 0);
  const variavel = doMes.filter((t) => !t.fixa && !t.parcela).reduce((s, t) => s + pesoNoLimite(t), 0);
  const futuras = aVencer(contas, hoje).filter((c) => c.categoriaId === categoriaId).reduce((s, c) => s + c.valor, 0);
  return fixo + futuras + Math.round((Math.max(0, variavel) * diasNoMes(mesDe(hoje))) / diaDe(hoje));
}

export interface PontoRitmo { dia: number; esperado: Centavos; real: Centavos | null }
/** Esperado: fixas na data delas e o restante do limite distribuído por dia. */
export function calcularRitmo(ts: Transacao[], contas: ContaAPagar[], limite: Centavos, hoje: Data): PontoRitmo[] {
  const mes = mesDe(hoje);
  const total = diasNoMes(mes);
  const doMes = ts.filter((t) => mesDe(t.data) === mes);
  const fixas = [
    ...doMes.filter((t) => t.fixa).map((t) => ({ dia: diaDe(t.data), valor: pesoNoLimite(t) })),
    ...aVencer(contas, hoje).map((c) => ({ dia: diaDe(c.data), valor: c.valor })),
  ];
  const livre = Math.max(0, limite - fixas.reduce((s, f) => s + f.valor, 0));
  return Array.from({ length: total }, (_, i) => {
    const dia = i + 1;
    return {
      dia,
      esperado: fixas.filter((f) => f.dia <= dia).reduce((s, f) => s + f.valor, 0) + Math.round((livre * dia) / total),
      real: dia <= diaDe(hoje) ? doMes.filter((t) => diaDe(t.data) <= dia).reduce((s, t) => s + pesoNoLimite(t), 0) : null,
    };
  });
}
