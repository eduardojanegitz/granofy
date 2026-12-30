"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CONTAS, HOJE, RECORRENTES } from "@/dados/demo";
import { mesCurto, nomeMes } from "@/domain/datas";
import { formatarBRL, lerCentavos } from "@/domain/dinheiro";
import { prever, simularCompra, type PontoPrevisao } from "@/domain/previsao";
import { useLoja } from "@/estado/loja";
import { Icone } from "@/ui/Icone";
import { BotaoLancar, Dinheiro, DinheiroVivo, Estados, Titulo, useBRL } from "@/ui/pecas";

const CARTAO = CONTAS.find((c) => c.cartao)!.cartao!;

export function Previsao() {
  const l = useLoja();
  const [meses, setMeses] = useState(6);
  const [sel, setSel] = useState<number | null>(null);
  const [valor, setValor] = useState("");
  const [vezes, setVezes] = useState(10);
  const compra = lerCentavos(valor);
  const base = prever({ ...l.entrada, meses });
  const cenario = compra ? prever({ ...l.entrada, meses, faturas: simularCompra(l.entrada.faturas, compra, vezes, HOJE, CARTAO) }) : null;
  const i = Math.min(sel ?? meses, meses);
  const visto = (cenario ?? base)[i]!;
  const menor = cenario?.reduce((a, b) => (b.saldo < a.saldo ? b : a));

  return (
    <Estados vazio={{ titulo: "Ainda não dá para prever", texto: "Com receitas, contas fixas e alguns gastos, o app projeta seu saldo de 3 a 12 meses.", acao: <BotaoLancar /> }}>
      <Titulo extra={
        <div role="group" aria-label="Período" className="flex rounded-2xl bg-superficie p-1">
          {[3, 6, 12].map((m) => <button key={m} type="button" aria-pressed={meses === m} onClick={() => { setMeses(m); setSel(null); }} className="min-h-11 rounded-xl px-4 font-bold text-nevoa aria-pressed:bg-creme aria-pressed:text-noite">{m} meses</button>)}
        </div>}>Previsão</Titulo>
      <div className="grid gap-9 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:gap-14">
        <section aria-label="Saldo previsto" className="min-w-0">
          <p className="text-lg text-nevoa">{cenario ? "Com a compra, no" : "No"} fim de {nomeMes(visto.mes)} de {visto.mes.slice(0, 4)}, sua conta deve ter</p>
          <p className="numero mt-1 text-[clamp(3rem,14vw,5rem)]"><DinheiroVivo valor={visto.saldo} /></p>
          <p className="mt-2">{visto.min === visto.max ? "Só compromissos já conhecidos." : <>Faixa provável: de <Dinheiro valor={visto.min} /> a <Dinheiro valor={visto.max} /></>}</p>
          <Grafico base={base} cenario={cenario} sel={i} aoEscolher={setSel} />
          <p className="mt-4 flex gap-2 text-sm text-nevoa"><Icone nome="alerta" className="size-5" /><span>Previsão preliminar: há só {RECORRENTES.mesesDeHistorico} meses de histórico. Aqui a compra no cartão conta no vencimento da fatura, não na data da compra.</span></p>
          <h2 className="mt-8 text-2xl font-bold tracking-tight">De onde vem {nomeMes(visto.mes)}</h2>
          <ul className="mt-2">
            {visto.itens.map((it) => (
              <li key={it.rotulo} className="flex min-h-12 items-center justify-between gap-4 border-b border-linha py-2"><span>{it.rotulo}</span>
                <span className={`inline-flex items-center gap-1 font-bold ${it.valor > 0 ? "text-entrou" : "text-saiu"}`}><Icone nome={it.valor > 0 ? "entrou" : "saiu"} className="size-4" /><span className="sr-only">{it.valor > 0 ? "Entra" : "Sai"}</span><Dinheiro valor={Math.abs(it.valor)} /></span></li>
            ))}
          </ul>
        </section>
        <div className="grid content-start gap-9">
          <section aria-labelledby="ese" className="rounded-[28px] bg-superficie p-5 sm:p-7">
            <h2 id="ese" className="text-3xl font-extrabold tracking-tight">E se eu comprar…</h2>
            <p className="mt-1 text-nevoa">É só uma simulação. Nada muda nos seus dados.</p>
            <label className="mt-5 block font-semibold">Valor da compra<input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="4.000" className="campo mt-1 text-xl font-semibold placeholder:text-[#8f9ac9]" /></label>
            {valor && !compra && <p className="mt-2 text-sm font-semibold">Escreva um valor como 4.000 ou 4000,50.</p>}
            <label className="mt-4 block font-semibold">Em {vezes === 1 ? "1 vez" : `${vezes} vezes`}<input type="range" min={1} max={24} value={vezes} onChange={(e) => setVezes(Number(e.target.value))} className="mt-2 h-11 w-full accent-tangerina" /></label>
            <div aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                {menor && compra ? (
                  <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    <p className="text-lg">{menor.saldo < 0 ? <>Seu saldo ficaria negativo em <strong>{nomeMes(menor.mes)}</strong>: <strong><Dinheiro valor={menor.saldo} /></strong>.</> : <>Seu menor saldo seria <strong><Dinheiro valor={menor.saldo} /></strong>, no fim de {nomeMes(menor.mes)}.</>}</p>
                    <button type="button" className="botao-quieto mt-4" onClick={() => setValor("")}>Limpar simulação</button>
                  </motion.div>
                ) : <button type="button" className="botao" onClick={() => { setValor("4.000"); setVezes(10); }}>Testar {formatarBRL(400000)} em 10x</button>}
              </AnimatePresence>
            </div>
          </section>
          <Link href="/demo/metas" className="flex min-h-16 items-center gap-3 border-y border-linha py-3 lg:hidden"><Icone nome="meta" /><span className="flex-1"><strong className="block">Metas</strong><span className="text-sm text-nevoa">Os aportes já entram nesta previsão</span></span><Icone nome="seta" className="size-5" /></Link>
        </div>
      </div>
    </Estados>
  );
}

const L = 640, A = 280;
function Grafico({ base, cenario, sel, aoEscolher }: { base: PontoPrevisao[]; cenario: PontoPrevisao[] | null; sel: number; aoEscolher: (i: number) => void }) {
  const brl = useBRL();
  const todos = [...base, ...(cenario ?? [])];
  const max = Math.max(...todos.map((p) => p.max), 100000), min = Math.min(0, ...todos.map((p) => p.min));
  const x = (i: number) => 22 + (i / (base.length - 1)) * (L - 44);
  const y = (v: number) => 14 + ((max - v) / (max - min)) * (A - 58);
  const linha = (ps: PontoPrevisao[]) => ps.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.saldo).toFixed(1)}`).join("");
  const faixa = (ps: PontoPrevisao[]) => `${ps.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.max).toFixed(1)}`).join("")}${ps.map((p, i) => `L${x(i).toFixed(1)} ${y(p.min).toFixed(1)}`).reverse().join("")}Z`;
  const passo = base.length > 8 ? 2 : 1;
  const ativo = cenario ?? base;
  return (
    <figure className="mt-5">
      <svg viewBox={`0 0 ${L} ${A}`} className="w-full touch-pan-y" aria-hidden onPointerDown={ir} onPointerMove={(e) => { if (e.pointerType === "mouse" || e.buttons) ir(e); }}>
        <path d={faixa(ativo)} fill="#8FA2EA" opacity=".24" />
        <path d={`M22 ${y(0)}H${L - 22}`} stroke="#6D7AB8" strokeWidth="2" />
        <text x={L - 22} y={y(0) - 7} textAnchor="end" fill="#B4BDDF" fontSize="16">zero</text>
        <path d={`M${x(sel)} 8V${A - 34}`} stroke="#B4BDDF" strokeWidth="2" strokeDasharray="3 5" />
        {cenario && <path d={linha(base)} fill="none" stroke="#8FA2EA" strokeWidth="3" strokeDasharray="7 6" />}
        <motion.path key={base.length} d={linha(ativo)} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: [0.12, 0.9, 0.2, 1] }} fill="none" stroke="#FFF3E0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(sel)} cy={y(ativo[sel]!.saldo)} r="9" fill="#FFF3E0" stroke="#0B1026" strokeWidth="4" />
        {base.map((p, i) => i % passo === 0 && <text key={p.mes} x={x(i)} y={A - 8} textAnchor="middle" fontSize="18" fontWeight={i === sel ? 800 : 500} fill={i === sel ? "#FFF3E0" : "#B4BDDF"}>{mesCurto(p.mes)}</text>)}
      </svg>
      <figcaption>
        {cenario && <span className="mb-2 flex flex-wrap gap-x-5 text-sm"><span className="inline-flex items-center gap-2"><svg width="22" height="6" aria-hidden><path d="M0 3h22" stroke="#FFF3E0" strokeWidth="4" /></svg>Com a compra</span><span className="inline-flex items-center gap-2 text-nevoa"><svg width="22" height="6" aria-hidden><path d="M0 3h22" stroke="#8FA2EA" strokeWidth="3" strokeDasharray="5 4" /></svg>Sem a compra</span></span>}
        <label className="flex items-center gap-3 text-sm text-nevoa">Mês<input type="range" min={0} max={base.length - 1} value={sel} onChange={(e) => aoEscolher(Number(e.target.value))} aria-valuetext={`${nomeMes(ativo[sel]!.mes)}: ${brl(ativo[sel]!.saldo)}`} className="h-11 flex-1 accent-creme" /></label>
        <details><summary className="flex min-h-11 list-none items-center gap-1 text-sm font-bold"><Icone nome="seta" className="size-4" />Ver em tabela</summary>
          <div className="overflow-x-auto"><table className="tabular w-full text-sm"><thead><tr className="text-left text-nevoa"><th className="py-1 pr-3 font-semibold">Mês</th><th className="pr-3 text-right font-semibold">Mínimo</th><th className="pr-3 text-right font-semibold">Provável</th><th className="text-right font-semibold">Máximo</th></tr></thead>
            <tbody>{ativo.map((p) => <tr key={p.mes} className="border-t border-linha"><th scope="row" className="py-1.5 pr-3 text-left font-semibold">{mesCurto(p.mes)}/{p.mes.slice(2, 4)}</th><td className="pr-3 text-right">{brl(p.min)}</td><td className="pr-3 text-right font-bold">{brl(p.saldo)}</td><td className="text-right">{brl(p.max)}</td></tr>)}</tbody></table></div></details>
      </figcaption>
    </figure>
  );
  function ir(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    aoEscolher(Math.max(0, Math.min(base.length - 1, Math.round((((e.clientX - r.left) / r.width) * L - 22) / ((L - 44) / (base.length - 1))))));
  }
}
