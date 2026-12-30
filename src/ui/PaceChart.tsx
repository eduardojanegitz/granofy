"use client";
import { motion } from "motion/react";
import { useState } from "react";
import type { PacePoint } from "@/domain/limits";
import { useBRL } from "./primitives";

const L = 600, A = 210, B = 26;
export function PaceChart({ points, limit }: { points: PacePoint[]; limit: number }) {
  const brl = useBRL();
  const [day, setDay] = useState<number | null>(null);
  const ceiling = Math.max(limit, ...points.map((p) => p.actual ?? 0)) * 1.06;
  const x = (d: number) => ((d - 1) / (points.length - 1)) * (L - 12) + 6;
  const y = (v: number) => A - B - (Math.max(0, v) / ceiling) * (A - B - 10);
  const line = (vs: [number, number][]) => vs.map(([d, v], i) => `${i ? "L" : "M"}${x(d).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const actuals = points.filter((p): p is PacePoint & { actual: number } => p.actual !== null);
  const last = actuals.at(-1);
  const point = points[(day ?? last?.day ?? 1) - 1]!;
  return (
    <figure>
      <p className="tabular flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-live="off">
        <span className="font-bold">Dia {point.day}</span>
        <span className="inline-flex items-center gap-2"><svg width="22" height="6" aria-hidden><path d="M0 3h22" stroke="#FFF3E0" strokeWidth="4" /></svg>Gasto {point.actual === null ? "ainda não" : brl(point.actual)}</span>
        <span className="inline-flex items-center gap-2 text-mist"><svg width="22" height="6" aria-hidden><path d="M0 3h22" stroke="#8FA2EA" strokeWidth="3" strokeDasharray="5 4" /></svg>Esperado {brl(point.expected)}</span>
      </p>
      <svg viewBox={`0 0 ${L} ${A}`} className="mt-3 w-full touch-pan-y" aria-hidden
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setDay(Math.max(1, Math.min(points.length, Math.round(((e.clientX - r.left) / r.width) * (points.length - 1)) + 1))); }}
        onPointerLeave={() => setDay(null)}>
        <path d={`M6 ${y(limit)}H${L - 6}`} stroke="#35417A" strokeWidth="2" />
        <path d={`M6 ${y(0)}H${L - 6}`} stroke="#35417A" strokeWidth="2" />
        <path d={line(points.map((p) => [p.day, p.expected]))} fill="none" stroke="#8FA2EA" strokeWidth="3" strokeDasharray="7 6" />
        <motion.path initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.12, 0.9, 0.2, 1] }} d={line(actuals.map((p) => [p.day, p.actual]))} fill="none" stroke="#FFF3E0" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        {day !== null && <path d={`M${x(day)} 6V${y(0)}`} stroke="#B4BDDF" strokeWidth="2" />}
        <circle cx={x(point.day)} cy={y(point.actual ?? point.expected)} r="8" fill="#FFF3E0" stroke="#0B1026" strokeWidth="4" />
        <g fill="#B4BDDF" fontSize="17" fontWeight="600"><text x="6" y={A - 4}>1</text><text x={x(15)} y={A - 4} textAnchor="middle">15</text><text x={L - 6} y={A - 4} textAnchor="end">{points.length}</text></g>
      </svg>
      <figcaption className="sr-only">Até o dia {last?.day}, gasto de {brl(last?.actual ?? 0)} contra {brl(points[(last?.day ?? 1) - 1]?.expected ?? 0)} esperados. Limite do mês: {brl(limit)}.</figcaption>
    </figure>
  );
}
