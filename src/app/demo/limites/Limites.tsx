"use client";
import { motion } from "motion/react";
import { HOJE } from "@/dados/demo";
import { diaDe, diasNoMes, mesDe } from "@/domain/datas";
import { projetarFechamento } from "@/domain/limites";
import { useLoja } from "@/estado/loja";
import { Icone } from "@/ui/Icone";
import { BotaoLancar, Dinheiro, Estados, Titulo } from "@/ui/pecas";

const HOJE_PCT = (diaDe(HOJE) / diasNoMes(mesDe(HOJE))) * 100;

export function Limites() {
  const l = useLoja();
  const geral = l.folga;
  const pct = Math.round((geral.gasto / geral.limite) * 100);
  const ordenadas = [...l.porCategoria].sort((a, b) => b.gasto / b.limite - a.gasto / a.limite);
  const mudar = (id: string, delta: number) => l.setCategorias((cs) => cs.map((c) => (c.id === id ? { ...c, limite: Math.max(5000, c.limite + delta) } : c)));
  return (
    <Estados vazio={{ titulo: "Seus limites aparecem aqui", texto: "Depois do primeiro gasto, cada categoria mostra quanto já foi e quanto ainda cabe.", acao: <BotaoLancar /> }}>
      <Titulo>Limites</Titulo>
      <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-14">
        <section className="placa em-creme self-start rounded-[28px] p-5 sm:p-7" aria-label="Limite geral">
          <p className="text-lg font-semibold">{pct}% do limite de dezembro</p>
          <p className="numero mt-1 text-6xl"><Dinheiro valor={geral.gasto} /></p>
          <p className="mt-2 text-lg">de <Dinheiro valor={geral.limite} /></p>
          <div className="relative mt-5 h-6 overflow-hidden rounded-lg bg-creme-fundo" aria-hidden><motion.div className="h-full origin-left bg-noite" initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, geral.gasto / geral.limite) }} transition={{ duration: 0.7, ease: [0.12, 0.9, 0.2, 1] }} /></div>
          <p className="mt-5">Você recebe um aviso em 80% e outro em 100%.</p>
          <p className="mt-2 text-sm">Nesta tela, a compra no cartão conta na data da compra. Parcelas contam uma por mês.</p>
        </section>
        <section aria-label="Por categoria">
          <p className="mb-1 flex items-center gap-2 text-sm text-nevoa"><svg width="4" height="18" aria-hidden><path d="M2 0v18" stroke="#FFF3E0" strokeWidth="3" /></svg>A marca vertical mostra em que ponto do mês estamos</p>
          <ul>
            {ordenadas.map((c) => {
              const projecao = projetarFechamento(l.transacoes, l.aPagar, HOJE, c.id);
              const uso = c.gasto / c.limite;
              return (
                <motion.li layout key={c.id} transition={{ duration: 0.24 }} className="border-b border-linha">
                  <details className="group">
                    <summary className="list-none py-4">
                      <span className="flex items-center gap-3"><Icone nome={c.icone} cor={c.cor} /><span className="flex-1 text-lg font-bold">{c.nome}</span><Dinheiro valor={c.gasto} className="font-bold" /></span>
                      <span className="relative mt-2.5 block h-5" aria-hidden>
                        <span className="absolute inset-0 overflow-hidden rounded-md bg-relevo"><motion.span className="block h-full origin-left bg-[#8FA2EA]" initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0, Math.min(1, uso)) }} transition={{ duration: 0.7, ease: [0.12, 0.9, 0.2, 1] }} /></span>
                        <span className="absolute -inset-y-1 w-[3px] rounded bg-creme ring-2 ring-noite" style={{ left: `${HOJE_PCT}%` }} />
                      </span>
                      <span className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm text-nevoa">
                        <span className={`inline-flex items-center gap-1.5 ${c.nivel === "livre" ? "" : "font-bold text-creme"}`}>{c.nivel !== "livre" && <Icone nome="alerta" className="size-4" />}{Math.round(uso * 100)}% usado{c.nivel === "perto" ? ", perto do limite" : c.nivel === "atingido" ? ", limite atingido" : ""}</span>
                        <span>{c.gasto <= c.limite ? <>Restam <Dinheiro valor={c.limite - c.gasto} /></> : <>Passou <Dinheiro valor={c.gasto - c.limite} /></>}</span>
                      </span>
                    </summary>
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
                      <p className="max-w-[38ch]">{projecao > c.limite ? <>Neste ritmo, dezembro fecha em <strong><Dinheiro valor={projecao} /></strong>, <Dinheiro valor={projecao - c.limite} /> acima.</> : <>Neste ritmo, dezembro fecha em <strong><Dinheiro valor={projecao} /></strong>, dentro do limite.</>}</p>
                      <div className="flex items-center gap-2" role="group" aria-label={`Limite de ${c.nome}`}>
                        <button type="button" className="botao-quieto size-11 p-0 text-2xl" aria-label="Diminuir R$ 50" onClick={() => mudar(c.id, -5000)}>−</button>
                        <span className="min-w-28 text-center" aria-live="polite"><span className="block text-xs text-nevoa">Limite</span><Dinheiro valor={c.limite} className="font-bold" /></span>
                        <button type="button" className="botao-quieto size-11 p-0 text-2xl" aria-label="Aumentar R$ 50" onClick={() => mudar(c.id, 5000)}>+</button>
                      </div>
                    </div>
                  </details>
                </motion.li>
              );
            })}
          </ul>
        </section>
      </div>
    </Estados>
  );
}
