"use client";
import { motion } from "motion/react";
import { HOJE, type Meta } from "@/dados/demo";
import { mesDe, nomeMes, somarMesesAoMes } from "@/domain/datas";
import { aporteNecessario } from "@/domain/previsao";
import { useLoja } from "@/estado/loja";
import { Icone } from "@/ui/Icone";
import { Dinheiro, DinheiroVivo, Estados, Titulo } from "@/ui/pecas";

const distancia = (prazo: string) => { let n = 1; while (somarMesesAoMes(mesDe(HOJE), n) < prazo) n++; return n; };

export function Metas() {
  const l = useLoja();
  const mudar = (id: string, p: Partial<Meta>) => l.setMetas((ms) => ms.map((m) => (m.id === id ? { ...m, ...p } : m)));
  return (
    <Estados vazio={{ titulo: "Nenhuma meta por enquanto", texto: "Uma meta tem valor e prazo. O app calcula quanto guardar por mês e já desconta isso da previsão." }}>
      <Titulo>Metas</Titulo>
      <div className="grid gap-10 xl:grid-cols-2">
        {l.metas.map((m) => {
          const pct = Math.min(1, m.guardado / m.alvo);
          const preciso = aporteNecessario(m.alvo, m.guardado, HOJE, m.prazo);
          const basta = m.aporte >= preciso;
          return (
            <section key={m.id} aria-label={m.nome}>
              <div className="relative overflow-hidden rounded-[28px] bg-relevo">
                <Face m={m} />
                <motion.div className="em-creme absolute inset-0 bg-creme text-noite" aria-hidden initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: `inset(0 ${(1 - pct) * 100}% 0 0)` }} transition={{ duration: 0.8, ease: [0.12, 0.9, 0.2, 1] }}><Face m={m} /></motion.div>
              </div>
              <p className="mt-4 text-lg">Para chegar em {nomeMes(m.prazo)} de {m.prazo.slice(0, 4)}, guarde <strong><DinheiroVivo valor={preciso} className="tabular" /> por mês</strong>.</p>
              <p className="mt-1 flex items-center gap-2 text-nevoa"><Icone nome={basta ? "certo" : "alerta"} className="size-5" />{basta ? <span>Seu aporte de <Dinheiro valor={m.aporte} /> dá conta.</span> : <span>Seu aporte hoje é de <Dinheiro valor={m.aporte} />.</span>}</p>
              <label className="mt-3 block font-semibold">Mudar o prazo
                <input type="range" min={1} max={36} value={distancia(m.prazo)} aria-valuetext={`${nomeMes(m.prazo)} de ${m.prazo.slice(0, 4)}`} onChange={(e) => mudar(m.id, { prazo: somarMesesAoMes(mesDe(HOJE), Number(e.target.value)) })} className="h-11 w-full accent-creme" />
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="botao" onClick={() => { const antes = m.guardado; mudar(m.id, { guardado: Math.min(m.alvo, m.guardado + m.aporte) }); l.avisar("Aporte registrado", () => mudar(m.id, { guardado: antes })); }} disabled={m.guardado >= m.alvo}>Registrar aporte</button>
                {!basta && <button type="button" className="botao-quieto" onClick={() => mudar(m.id, { aporte: preciso })}>Ajustar aporte</button>}
              </div>
            </section>
          );
        })}
      </div>
    </Estados>
  );
}
function Face({ m }: { m: Meta }) {
  return (
    <div className="p-5 sm:p-7">
      <p className="whitespace-nowrap text-lg font-bold">{m.nome}</p>
      <p className="numero mt-6 text-6xl">{Math.floor((m.guardado / m.alvo) * 100)}%</p>
      <p className="mt-3 whitespace-nowrap font-semibold"><Dinheiro valor={m.guardado} /> de <Dinheiro valor={m.alvo} /></p>
    </div>
  );
}
