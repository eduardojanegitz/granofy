"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { A_PAGAR, CATEGORIAS, CONTAS, HOJE, LIMITE_GERAL, METAS, RECORRENTES, SALDO_ATUAL, TRANSACOES, TRANSACOES_CALMAS, type Categoria, type Meta } from "@/dados/demo";
import { chaveEstabelecimento, type Regra } from "@/domain/categorias";
import { diaDe, mesDe, somarMeses } from "@/domain/datas";
import { dividirEmParcelas } from "@/domain/dinheiro";
import type { Interpretacao } from "@/domain/lancamento";
import { calcularFolga, calcularRitmo, gastoNoMes, nivelDoLimite } from "@/domain/limites";
import { faturasPorMes, type EntradaPrevisao } from "@/domain/previsao";
import type { ContaAPagar, Transacao } from "@/domain/tipos";
import type { Humor } from "@/ui/Capivara";

export type Situacao = "atencao" | "calma" | "vazio" | "carregando" | "erro" | "offline";
export type Escopo = "esta" | "parecidas" | "futuras";
interface Aviso { texto: string; desfazer?: () => void; chave: number }

function useValorDaLoja(ocultoInicial: boolean) {
  const [situacao, setSituacao] = useState<Situacao>("atencao");
  const [transacoes, setTransacoes] = useState<Transacao[]>(TRANSACOES);
  const [categorias, setCategorias] = useState<Categoria[]>(CATEGORIAS);
  const [metas, setMetas] = useState<Meta[]>(METAS);
  const [regras, setRegras] = useState<Regra[]>([]);
  const [corrigidos, setCorrigidos] = useState<Record<string, string>>({});
  const [oculto, setOculto] = useState(ocultoInicial);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [festa, setFesta] = useState(false);
  const [lancando, setLancando] = useState(false);
  const [demoAberta, setDemoAberta] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const seq = useRef(0);

  const vazio = situacao === "vazio";
  const avisar = useCallback((texto: string, desfazer?: () => void) => setAviso({ texto, desfazer, chave: ++seq.current }), []);
  const comemorar = useCallback(() => {
    clearTimeout(relogio.current);
    setFesta(true);
    relogio.current = setTimeout(() => setFesta(false), 2600);
  }, []);

  const mudarSituacao = (s: Situacao) => {
    setTransacoes((atual) => {
      const manuais = situacao === "vazio" || s === "vazio" ? [] : atual.filter((t) => t.origem === "manual").map((t) => (s === "offline" ? t : { ...t, naFila: false }));
      return s === "vazio" ? [] : [...manuais, ...(s === "calma" ? TRANSACOES_CALMAS : TRANSACOES)];
    });
    setMetas(s === "vazio" ? [] : METAS);
    setCategorias(CATEGORIAS);
    setRegras([]);
    setCorrigidos({});
    setSituacao(s);
  };

  const lancar = (i: Interpretacao & { categoriaId: string | null; motivo: string; contaId: string }) => {
    const base = `m${++seq.current}`;
    const novas = dividirEmParcelas(i.valor, i.parcelas).map((valor, k): Transacao => ({
      id: `${base}-${k}`, data: somarMeses(i.data, k), descricao: i.descricao, valor, tipo: i.tipo, categoriaId: i.tipo === "gasto" ? i.categoriaId : null,
      contaId: i.contaId, motivo: i.motivo, origem: "manual", naFila: situacao === "offline",
      parcela: i.parcelas > 1 ? { n: k + 1, total: i.parcelas } : undefined,
    }));
    setTransacoes((ts) => [...novas, ...ts]);
    if (vazio) setSituacao("calma");
    const nome = i.tipo === "gasto" ? "Gasto salvo" : "Recebimento salvo";
    avisar(situacao === "offline" ? `${nome} no aparelho. Envia quando a conexão voltar.` : nome, () => setTransacoes((ts) => ts.filter((t) => !t.id.startsWith(`${base}-`))));
  };

  const recategorizar = (alvo: Transacao, categoriaId: string, escopo: Escopo) => {
    const chave = chaveEstabelecimento(alvo.descricao);
    const antes = { transacoes, regras, corrigidos };
    const muda = (t: Transacao) => t.id === alvo.id || (escopo !== "esta" && chaveEstabelecimento(t.descricao) === chave);
    const novas = transacoes.map((t) => (muda(t) ? { ...t, categoriaId, motivo: escopo === "futuras" ? `Sua regra: contém "${alvo.descricao}"` : "Você escolheu esta categoria" } : t));
    setTransacoes(novas);
    if (escopo === "futuras") setRegras((r) => [...r.filter((x) => x.contem !== alvo.descricao), { contem: alvo.descricao, categoriaId }]);
    if (escopo === "parecidas") setCorrigidos((c) => ({ ...c, [chave]: categoriaId }));
    const n = transacoes.filter(muda).length;
    avisar(n > 1 ? `${n} transações atualizadas` : "Categoria atualizada", () => {
      setTransacoes(antes.transacoes);
      setRegras(antes.regras);
      setCorrigidos(antes.corrigidos);
    });
    if (transacoes.some(precisaRevisar) && !novas.some(precisaRevisar)) comemorar();
  };

  const derivado = useMemo(() => {
    const mes = mesDe(HOJE);
    const aPagar: ContaAPagar[] = vazio ? [] : A_PAGAR;
    const passadas = transacoes.filter((t) => t.data <= HOJE);
    const folga = calcularFolga(transacoes, aPagar, LIMITE_GERAL, HOJE);
    const ritmo = calcularRitmo(transacoes, aPagar, LIMITE_GERAL, HOJE);
    const faturas = faturasPorMes(transacoes, CONTAS);
    const porCategoria = categorias.map((c) => {
      const gasto = gastoNoMes(transacoes, mes, c.id);
      return { ...c, gasto, nivel: nivelDoLimite(gasto, c.limite) };
    });
    const ajusteManual = transacoes.filter((t) => t.origem === "manual" && t.contaId === "corrente" && t.data <= HOJE)
      .reduce((s, t) => s + (t.tipo === "receita" ? t.valor : -t.valor), 0);
    const entrada: EntradaPrevisao = {
      hoje: HOJE, meses: 12, saldo: SALDO_ATUAL + ajusteManual, receitaMensal: RECORRENTES.receita, fixasMensais: RECORRENTES.fixas,
      assinaturas: RECORRENTES.assinaturas, variavelMedia: RECORRENTES.variavelMedia, variavelDesvio: RECORRENTES.variavelDesvio,
      aportes: metas.reduce((s, m) => s + m.aporte, 0), contasRestantes: aPagar.reduce((s, c) => s + c.valor, 0), faturas,
    };
    const ponto = ritmo[diaDe(HOJE) - 1]!;
    const revisar = transacoes.filter((t) => t.data <= HOJE && precisaRevisar(t));
    const perto = porCategoria.filter((c) => c.nivel !== "livre");
    const diferenca = (ponto.real ?? 0) - ponto.esperado;
    return { aPagar, passadas, folga, ritmo, faturas, porCategoria, entrada, revisar, perto, diferenca, faturaAtual: faturas[mes] ?? 0 };
  }, [transacoes, categorias, metas, vazio]);

  const humor: Humor = festa ? "comemorando" : vazio ? "boas-vindas" : situacao === "offline" ? "dormindo"
    : situacao === "carregando" || situacao === "erro" ? "pensativa"
    : derivado.perto.length || derivado.folga.folga <= 0 || derivado.diferenca > LIMITE_GERAL * 0.05 ? "atenta" : "tranquila";

  return {
    ...derivado, humor, situacao, mudarSituacao, vazio, transacoes, categorias, setCategorias, metas, setMetas, regras, setRegras, corrigidos,
    oculto, setOculto, aviso, setAviso, avisar, comemorar, lancando, setLancando, demoAberta, setDemoAberta, lancar, recategorizar,
  };
}
export const precisaRevisar = (t: Transacao) => t.tipo === "gasto" && t.categoriaId === null;

const Contexto = createContext<ReturnType<typeof useValorDaLoja> | null>(null);
export function Provedor({ children, ocultoInicial = false }: { children: ReactNode; ocultoInicial?: boolean }) {
  return <Contexto.Provider value={useValorDaLoja(ocultoInicial)}>{children}</Contexto.Provider>;
}
export function useLoja() {
  const v = useContext(Contexto);
  if (!v) throw new Error("useLoja fora do Provedor");
  return v;
}
