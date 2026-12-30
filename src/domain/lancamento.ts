import { lerCentavos, type Centavos } from "./dinheiro.ts";
import { dataValida, diaDe, mesDe, somarDias, somarMesesAoMes, type Data } from "./datas.ts";
import { normalizar } from "./categorias.ts";
import type { Conta } from "./tipos.ts";

export interface Interpretacao {
  tipo: "gasto" | "receita";
  valor: Centavos;
  descricao: string;
  data: Data;
  parcelas: number;
  contaId: string | null;
  /** Havia mais de um número possível. A tela pede para conferir. */
  valorIncerto: boolean;
}
export type Resultado = { ok: true; valor: Interpretacao } | { ok: false; falta: "texto" | "valor" };

const RECEITA = new Set(["recebi", "ganhei", "entrou", "salario"]);
const LIGACAO = new Set(["no", "na", "nos", "nas", "de", "do", "da", "em", "com", "por", "pra", "para", "o", "a", "reais", "gastei", "paguei", "comprei"]);

export function interpretar(texto: string, hoje: Data, contas: Conta[]): Resultado {
  const tokens = texto.trim().replace(/r\$\s*/gi, "R$").split(/\s+/).filter(Boolean);
  if (!tokens.length) return { ok: false, falta: "texto" };
  let tipo: "gasto" | "receita" = "gasto";
  let data = hoje;
  let parcelas = 1;
  let valorDaParcela: Centavos | null = null;
  let contaId: string | null = null;
  const usados = new Set<number>();
  const n = tokens.map(normalizar);

  for (let i = 0; i < n.length; i++) {
    if (usados.has(i)) continue;
    const t = n[i]!;
    const prox = n[i + 1];
    if (RECEITA.has(t)) {
      tipo = "receita";
      if (t !== "salario") usados.add(i);
    } else if (t === "hoje" || t === "ontem" || t === "anteontem") {
      data = somarDias(hoje, t === "hoje" ? 0 : t === "ontem" ? -1 : -2);
      usados.add(i);
    } else if (t === "dia" && prox && /^\d{1,2}$/.test(prox)) {
      const d = Number(prox);
      const mes = d <= diaDe(hoje) ? mesDe(hoje) : somarMesesAoMes(mesDe(hoje), -1);
      const [a, m] = mes.split("-").map(Number) as [number, number];
      if (dataValida(a, m, d)) {
        data = `${mes}-${String(d).padStart(2, "0")}`;
        usados.add(i).add(i + 1);
      }
    } else if (/^\d{1,2}\/\d{1,2}(\/\d{4})?$/.test(t)) {
      const [d, m, a] = t.split("/").map(Number) as [number, number, number | undefined];
      const montar = (ano: number) => `${ano}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      let ano = a ?? Number(hoje.slice(0, 4));
      if (a === undefined && montar(ano) > hoje) ano -= 1;
      if (dataValida(ano, m, d)) {
        data = montar(ano);
        usados.add(i);
      }
    } else if (/^\d{1,2}x$/.test(t)) {
      const q = Number(t.slice(0, -1));
      if (q >= 1 && q <= 48) {
        parcelas = q;
        usados.add(i);
        if (n[i - 1] === "em") usados.add(i - 1);
        const alvo = prox === "de" ? i + 2 : -1;
        const v = alvo > 0 && tokens[alvo] ? lerCentavos(tokens[alvo]) : null;
        if (v) {
          valorDaParcela = v;
          usados.add(i + 1).add(alvo);
        }
      }
    } else if (t === "pix") {
      usados.add(i);
      contaId ??= contas.find((c) => !c.cartao)?.id ?? null;
    } else {
      const conta = contas.find((c) => c.apelidos.includes(t));
      if (conta) {
        contaId = conta.id;
        usados.add(i);
        if (n[i - 1] === "no" || n[i - 1] === "na") usados.add(i - 1);
      }
    }
  }

  const candidatos = tokens
    .map((t, i) => ({ i, v: usados.has(i) ? null : lerCentavos(t), forte: /^R\$|[,.]\d{1,2}$/.test(t) }))
    .filter((c): c is { i: number; v: number; forte: boolean } => c.v !== null && c.v > 0);
  let valor = valorDaParcela !== null ? valorDaParcela * parcelas : null;
  let valorIncerto = false;
  if (valor === null) {
    const fortes = candidatos.filter((c) => c.forte);
    const grupo = fortes.length ? fortes : candidatos;
    const maior = [...grupo].sort((a, b) => b.v - a.v)[0];
    if (!maior) return { ok: false, falta: "valor" };
    valor = maior.v;
    valorIncerto = grupo.length > 1;
    usados.add(maior.i);
  }

  const resto = tokens.filter((_, i) => !usados.has(i));
  while (resto.length && LIGACAO.has(normalizar(resto[0]!))) resto.shift();
  while (resto.length && LIGACAO.has(normalizar(resto.at(-1)!))) resto.pop();
  const d = resto.join(" ") || (tipo === "receita" ? "Recebimento" : "Gasto sem descrição");
  if (tipo === "receita") parcelas = 1;
  return {
    ok: true,
    valor: { tipo, valor, descricao: d.charAt(0).toUpperCase() + d.slice(1), data, parcelas, contaId, valorIncerto },
  };
}
