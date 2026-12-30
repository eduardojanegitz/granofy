"use client";
import { motion } from "motion/react";
import { useState } from "react";
import type { PontoRitmo } from "@/domain/limites";
import { useBRL } from "./pecas";

const L = 600, A = 210, B = 26;
export function GraficoRitmo({ pontos, limite }: { pontos: PontoRitmo[]; limite: number }) {
  const brl = useBRL();
  const [dia, setDia] = useState<number | null>(null);
  const teto = Math.max(limite, ...pontos.map((p) => p.real ?? 0)) * 1.06;
  const x = (d: number) => ((d - 1) / (pontos.length - 1)) * (L - 12) + 6;
  const y = (v: number) => A - B - (Math.max(0, v) / teto) * (A - B - 10);
  const linha = (vs: [number, number][]) => vs.map(([d, v], i) => `${i ? "L" : "M"}${x(d).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const reais = pontos.filter((p): p is PontoRitmo & { real: number } => p.real !== null);
  const ultimo = reais.at(-1);
  const ponto = pontos[(dia ?? ultimo?.dia ?? 1) - 1]!;
  return (
    <figure>
      <p className="tabular flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-live="off">
        <span className="font-bold">Dia {ponto.dia}</span>
        <span className="inline-flex items-center gap-2"><svg width="22" height="6" aria-hidden><path d="M0 3h22" stroke="#FFF3E0" strokeWidth="4" /></svg>Gasto {ponto.real === null ? "ainda não" : brl(ponto.real)}</span>
        <span className="inline-flex items-center gap-2 text-nevoa"><svg width="22" height="6" aria-hidden><path d="M0 3h22" stroke="#8FA2EA" strokeWidth="3" strokeDasharray="5 4" /></svg>Esperado {brl(ponto.esperado)}</span>
      </p>
      <svg viewBox={`0 0 ${L} ${A}`} className="mt-3 w-full touch-pan-y" aria-hidden
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setDia(Math.max(1, Math.min(pontos.length, Math.round(((e.clientX - r.left) / r.width) * (pontos.length - 1)) + 1))); }}
        onPointerLeave={() => setDia(null)}>
        <path d={`M6 ${y(limite)}H${L - 6}`} stroke="#35417A" strokeWidth="2" />
        <path d={`M6 ${y(0)}H${L - 6}`} stroke="#35417A" strokeWidth="2" />
        <path d={linha(pontos.map((p) => [p.dia, p.esperado]))} fill="none" stroke="#8FA2EA" strokeWidth="3" strokeDasharray="7 6" />
        <motion.path initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.12, 0.9, 0.2, 1] }} d={linha(reais.map((p) => [p.dia, p.real]))} fill="none" stroke="#FFF3E0" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        {dia !== null && <path d={`M${x(dia)} 6V${y(0)}`} stroke="#B4BDDF" strokeWidth="2" />}
        <circle cx={x(ponto.dia)} cy={y(ponto.real ?? ponto.esperado)} r="8" fill="#FFF3E0" stroke="#0B1026" strokeWidth="4" />
        <g fill="#B4BDDF" fontSize="17" fontWeight="600"><text x="6" y={A - 4}>1</text><text x={x(15)} y={A - 4} textAnchor="middle">15</text><text x={L - 6} y={A - 4} textAnchor="end">{pontos.length}</text></g>
      </svg>
      <figcaption className="sr-only">Até o dia {ultimo?.dia}, gasto de {brl(ultimo?.real ?? 0)} contra {brl(pontos[(ultimo?.dia ?? 1) - 1]?.esperado ?? 0)} esperados. Limite do mês: {brl(limite)}.</figcaption>
    </figure>
  );
}
