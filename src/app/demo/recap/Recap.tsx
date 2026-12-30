"use client";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { brand } from "@/config/brand";
import { CATEGORIES, TOTAL_LIMIT, RECAP_MONTH, TRANSACTIONS } from "@/data/demo";
import { daysInMonth, monthOf, monthName } from "@/domain/dates";
import { spentInMonth } from "@/domain/limits";
import { useStore } from "@/state/store";
import { Capybara } from "@/ui/Capybara";
import { Icon } from "@/ui/Icon";
import { Money } from "@/ui/primitives";

const MONTH = monthName(RECAP_MONTH);
const inMonth = TRANSACTIONS.filter((t) => monthOf(t.date) === RECAP_MONTH);
const total = spentInMonth(TRANSACTIONS, RECAP_MONTH);
const shopping = inMonth.filter((t) => t.type === "expense");
const top = CATEGORIES.map((c) => ({ ...c, spent: spentInMonth(TRANSACTIONS, RECAP_MONTH, c.id) })).filter((c) => c.id !== "housing").sort((a, b) => b.spent - a.spent).slice(0, 3);
const noSpendDays = daysInMonth(RECAP_MONTH) - new Set(shopping.map((t) => t.date)).size;
const inside = CATEGORIES.filter((c) => spentInMonth(TRANSACTIONS, RECAP_MONTH, c.id) <= c.limit).length;
const DURATION = 6500;

interface Screen { background: string; text: string; body: ReactNode; light: boolean }
const SCREENS: Screen[] = [
  { background: "#0B1026", text: "#FFF3E0", light: false, body: <><Capybara mood="welcome" className="w-72 max-w-full" /><h1 className="text-6xl font-extrabold leading-[0.95] tracking-tighter sm:text-7xl">Seu {MONTH} em um minuto</h1><p className="text-xl">Toque nos lados para avançar ou voltar.</p></> },
  { background: "#FF7A1A", text: "#0B1026", light: true, body: <><h1 className="text-3xl font-bold">Em {MONTH} você gastou</h1><p className="figure text-[clamp(4rem,19vw,8rem)]"><Money amount={total} /></p><p className="text-xl font-semibold">em {shopping.length} compras e contas. {total <= TOTAL_LIMIT ? "Coube no limite do mês." : "Passou um pouco do limite do mês."}</p></> },
  { background: "#FFF3E0", text: "#0B1026", light: true, body: <><h1 className="text-5xl font-extrabold tracking-tighter">Fora a moradia, foi para cá</h1><ol className="grid w-full gap-5">{top.map((c, i) => <li key={c.id}><p className="flex justify-between gap-3 text-xl font-bold"><span>{c.name}</span><Money amount={c.spent} /></p><motion.div className="mt-1 h-11 origin-left rounded-lg bg-night" style={{ width: `${(c.spent / top[0]!.spent) * 100}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.7, ease: [0.12, 0.9, 0.2, 1] }} /></li>)}</ol></> },
  { background: "#3C52A8", text: "#FFF3E0", light: false, body: <><p className="figure text-[11rem] sm:text-[14rem]">{noSpendDays}</p><h1 className="text-5xl font-extrabold tracking-tighter">dias sem gastar nada</h1><Capybara mood="sleeping" className="w-60 self-end" /></> },
  { background: "#0B1026", text: "#FFF3E0", light: false, body: <><Capybara mood="celebrating" hat className="w-72 max-w-full" /><h1 className="text-5xl font-extrabold tracking-tighter">Quatro revisões seguidas</h1><p className="text-xl">Sua capivara ganhou um gorro. Ela evolui quando você revisa o mês, não quando você gasta.</p></> },
];

export function Recap() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const { hidden, setHidden } = useStore();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const last = SCREENS.length;
  const exit = useCallback(() => router.push("/demo"), [router]);
  const seek = useCallback((d: number) => setI((n) => Math.max(0, Math.min(last, n + d))), [last]);
  useEffect(() => {
    if (paused || reduced || i >= last) return;
    const t = setTimeout(() => seek(1), DURATION);
    return () => clearTimeout(t);
  }, [i, paused, reduced, seek, last]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "ArrowRight") seek(1); else if (e.key === "ArrowLeft") seek(-1); else if (e.key === "Escape") exit(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [seek, exit]);
  const screen = SCREENS[i];
  const light = screen?.light ?? true;
  return (
    <div className={`relative flex h-dvh flex-col overflow-hidden ${light ? "on-tangerine" : ""}`} style={{ background: screen?.background ?? "#FF7A1A", color: screen?.text ?? "#0B1026", transition: "background-color 240ms" }}>
      <div className="z-10 mx-auto w-full max-w-2xl px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: last + 1 }, (_, n) => <span key={n} className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: light ? "rgb(11 16 38 / .28)" : "rgb(255 243 224 / .3)" }}><span className="block h-full bg-current" style={{ opacity: n <= i ? 1 : 0 }} /></span>)}
        </div>
        <div className="mt-1 flex items-center justify-between">
          <p className="font-bold" aria-live="polite"><span className="sr-only">Tela </span>{i + 1} de {last + 1}</p>
          <div className="flex">
            {!reduced && i < last && <button type="button" className="grid size-11 place-items-center" aria-label={paused ? "Continuar" : "Pausar"} onClick={() => setPaused(!paused)}><Icon name={paused ? "play" : "pause"} /></button>}
            <button type="button" className="grid size-11 place-items-center" aria-label="Ocultar valores" aria-pressed={hidden} onClick={() => setHidden(!hidden)}><Icon name={hidden ? "eyeClosed" : "eye"} /></button>
            <button type="button" className="grid size-11 place-items-center" aria-label="Sair da retrospectiva" onClick={exit}><Icon name="close" /></button>
          </div>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.22 }} className="mx-auto flex h-full max-w-2xl flex-col items-start justify-center gap-5 overflow-y-auto px-6 pb-10">
            {screen ? screen.body : <ShareCard exit={exit} />}
          </motion.div>
        </AnimatePresence>
        <button type="button" aria-label="Voltar" disabled={i === 0} onClick={() => seek(-1)} className={`absolute inset-y-0 left-0 ${screen ? "w-1/3" : "w-10"}`} />
        {i < last && <button type="button" aria-label="Avançar" onClick={() => seek(1)} className="absolute inset-y-0 right-0 w-2/3" />}
      </div>
    </div>
  );
}

/** Imagem sem nenhum valor: só constância e proporção. Gerada no próprio aparelho. */
function ShareCard({ exit }: { exit: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [handleFailure, setFailed] = useState(false);
  const download = async () => {
    try {
      const svg = ref.current?.querySelector("svg");
      if (!svg) throw new Error("sem desenho");
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("width", "850"); clone.setAttribute("height", "725");
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
      await img.decode();
      const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
      const g = c.getContext("2d");
      if (!g) throw new Error("sem canvas");
      const face = getComputedStyle(document.documentElement).getPropertyValue("--face-display") || "sans-serif";
      g.fillStyle = "#FFF3E0"; g.fillRect(0, 0, 1080, 1350); g.drawImage(img, 90, 60);
      g.fillStyle = "#0B1026"; g.font = `800 96px ${face}`; g.fillText(`Meu ${MONTH}`, 90, 910);
      g.font = `700 50px ${face}`; g.fillText(`${inside} de ${CATEGORIES.length} limites respeitados`, 90, 1010); g.fillText("4 revisões seguidas", 90, 1085);
      g.fillText(brand.name, 90, 1260);
      const a = document.createElement("a"); a.download = `retrospectiva-${MONTH}.png`; a.href = c.toDataURL("image/png"); a.click();
      setFailed(false);
    } catch { setFailed(true); }
  };
  return (
    <>
      <div ref={ref} className="plate w-full max-w-xs self-center rounded-[28px] p-5">
        <Capybara hat className="w-full" />
        <h1 className="mt-2 text-4xl font-extrabold tracking-tighter">Meu {MONTH}</h1>
        <p className="mt-2 font-semibold">{inside} de {CATEGORIES.length} limites respeitados</p><p className="font-semibold">4 revisões seguidas</p>
        <p className="mt-4 font-display text-xl font-extrabold tracking-tight">{brand.name}</p>
      </div>
      <p className="self-center text-center font-semibold">Esta imagem não mostra nenhum valor.</p>
      <div className="z-10 flex flex-wrap justify-center gap-3 self-center">
        <button type="button" onClick={download} className="min-h-12 rounded-2xl bg-night px-5 font-bold text-cream">Baixar imagem</button>
        <button type="button" onClick={exit} className="min-h-12 rounded-2xl border-2 border-night px-5 font-bold">Ir para o início</button>
      </div>
      {handleFailure && <p role="alert" className="self-center font-semibold">Não deu para gerar a imagem neste navegador.</p>}
    </>
  );
}
