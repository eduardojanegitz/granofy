import type { Centavos } from "./dinheiro.ts";
import { dividirEmParcelas } from "./dinheiro.ts";
import { diaNoMes, mesDe, somarMeses, somarMesesAoMes, type Data, type Mes } from "./datas.ts";
import type { Conta, Transacao } from "./tipos.ts";

type Cartao = NonNullable<Conta["cartao"]>;

/** Compra até o dia do fechamento entra na fatura que fecha naquele mês. */
export function vencimentoDaCompra(data: Data, c: Cartao): Data {
  const fecha = diaNoMes(mesDe(data), c.fechamento);
  const mesFechamento = data <= fecha ? mesDe(data) : somarMesesAoMes(mesDe(data), 1);
  const mesVencimento = c.vencimento > c.fechamento ? mesFechamento : somarMesesAoMes(mesFechamento, 1);
  return diaNoMes(mesVencimento, c.vencimento);
}
export function faturasPorMes(ts: Transacao[], contas: Conta[]): Record<Mes, Centavos> {
  const r: Record<Mes, Centavos> = {};
  for (const t of ts) {
    const cartao = contas.find((c) => c.id === t.contaId)?.cartao;
    const peso = t.tipo === "gasto" ? t.valor : t.tipo === "estorno" ? -t.valor : 0;
    if (!cartao || !peso) continue;
    const m = mesDe(vencimentoDaCompra(t.data, cartao));
    r[m] = (r[m] ?? 0) + peso;
  }
  return r;
}

export interface EntradaPrevisao {
  hoje: Data; meses: number; saldo: Centavos;
  receitaMensal: Centavos; fixasMensais: Centavos; assinaturas: Centavos;
  variavelMedia: Centavos; variavelDesvio: Centavos; aportes: Centavos;
  contasRestantes: Centavos; faturas: Record<Mes, Centavos>;
}
export interface PontoPrevisao { mes: Mes; saldo: Centavos; min: Centavos; max: Centavos; itens: { rotulo: string; valor: Centavos }[] }

/** Visão de caixa: compras no cartão contam no vencimento da fatura. O primeiro ponto é o fim do mês atual. */
export function prever(e: EntradaPrevisao): PontoPrevisao[] {
  const atual = mesDe(e.hoje);
  const pontos: PontoPrevisao[] = [];
  let saldo = e.saldo;
  for (let k = 0; k <= e.meses; k++) {
    const mes = somarMesesAoMes(atual, k);
    const fatura = e.faturas[mes] ?? 0;
    const itens = k === 0
      ? [{ rotulo: "Contas até o fim do mês", valor: -e.contasRestantes }, { rotulo: "Fatura do cartão", valor: -fatura }]
      : [
          { rotulo: "Salário", valor: e.receitaMensal },
          { rotulo: "Contas fixas", valor: -e.fixasMensais },
          { rotulo: "Assinaturas", valor: -e.assinaturas },
          { rotulo: "Compras já feitas no cartão", valor: -fatura },
          { rotulo: "Média dos gastos variáveis", valor: -e.variavelMedia },
          { rotulo: "Aportes nas metas", valor: -e.aportes },
        ];
    saldo += itens.reduce((s, i) => s + i.valor, 0);
    const margem = Math.round(e.variavelDesvio * Math.sqrt(k));
    pontos.push({ mes, saldo, min: saldo - margem, max: saldo + margem, itens: itens.filter((i) => i.valor !== 0) });
  }
  return pontos;
}

/** Soma uma compra hipotética às faturas, sem tocar nos dados reais. */
export function simularCompra(faturas: Record<Mes, Centavos>, total: Centavos, parcelas: number, hoje: Data, cartao: Cartao): Record<Mes, Centavos> {
  const r = { ...faturas };
  dividirEmParcelas(total, parcelas).forEach((v, i) => {
    const m = mesDe(vencimentoDaCompra(somarMeses(hoje, i), cartao));
    r[m] = (r[m] ?? 0) + v;
  });
  return r;
}

/** Aporte mensal necessário, arredondado para cima em centavos. */
export function aporteNecessario(alvo: Centavos, guardado: Centavos, hoje: Data, prazo: Mes): Centavos {
  const [a1, m1] = mesDe(hoje).split("-").map(Number) as [number, number];
  const [a2, m2] = prazo.split("-").map(Number) as [number, number];
  const meses = Math.max(1, (a2 - a1) * 12 + (m2 - m1));
  return Math.max(0, Math.ceil((alvo - guardado) / meses));
}
