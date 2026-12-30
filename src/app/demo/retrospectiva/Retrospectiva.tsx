"use client";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { marca } from "@/config/marca";
import { CATEGORIAS, LIMITE_GERAL, MES_RETRO, TRANSACOES } from "@/dados/demo";
import { diasNoMes, mesDe, nomeMes } from "@/domain/datas";
import { gastoNoMes } from "@/domain/limites";
import { useLoja } from "@/estado/loja";
import { Capivara } from "@/ui/Capivara";
import { Icone } from "@/ui/Icone";
import { Dinheiro } from "@/ui/pecas";

const MES = nomeMes(MES_RETRO);
const doMes = TRANSACOES.filter((t) => mesDe(t.data) === MES_RETRO);
const total = gastoNoMes(TRANSACOES, MES_RETRO);
const compras = doMes.filter((t) => t.tipo === "gasto");
const topo = CATEGORIAS.map((c) => ({ ...c, gasto: gastoNoMes(TRANSACOES, MES_RETRO, c.id) })).filter((c) => c.id !== "moradia").sort((a, b) => b.gasto - a.gasto).slice(0, 3);
const diasSemGasto = diasNoMes(MES_RETRO) - new Set(compras.map((t) => t.data)).size;
const dentro = CATEGORIAS.filter((c) => gastoNoMes(TRANSACOES, MES_RETRO, c.id) <= c.limite).length;
const DURACAO = 6500;

interface Tela { fundo: string; texto: string; corpo: ReactNode; claro: boolean }
const TELAS: Tela[] = [
  { fundo: "#0B1026", texto: "#FFF3E0", claro: false, corpo: <><Capivara humor="boas-vindas" className="w-72 max-w-full" /><h1 className="text-6xl font-extrabold leading-[0.95] tracking-tighter sm:text-7xl">Seu {MES} em um minuto</h1><p className="text-xl">Toque nos lados para avançar ou voltar.</p></> },
  { fundo: "#FF7A1A", texto: "#0B1026", claro: true, corpo: <><h1 className="text-3xl font-bold">Em {MES} você gastou</h1><p className="numero text-[clamp(4rem,19vw,8rem)]"><Dinheiro valor={total} /></p><p className="text-xl font-semibold">em {compras.length} compras e contas. {total <= LIMITE_GERAL ? "Coube no limite do mês." : "Passou um pouco do limite do mês."}</p></> },
  { fundo: "#FFF3E0", texto: "#0B1026", claro: true, corpo: <><h1 className="text-5xl font-extrabold tracking-tighter">Fora a moradia, foi para cá</h1><ol className="grid w-full gap-5">{topo.map((c, i) => <li key={c.id}><p className="flex justify-between gap-3 text-xl font-bold"><span>{c.nome}</span><Dinheiro valor={c.gasto} /></p><motion.div className="mt-1 h-11 origin-left rounded-lg bg-noite" style={{ width: `${(c.gasto / topo[0]!.gasto) * 100}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.7, ease: [0.12, 0.9, 0.2, 1] }} /></li>)}</ol></> },
  { fundo: "#3C52A8", texto: "#FFF3E0", claro: false, corpo: <><p className="numero text-[11rem] sm:text-[14rem]">{diasSemGasto}</p><h1 className="text-5xl font-extrabold tracking-tighter">dias sem gastar nada</h1><Capivara humor="dormindo" className="w-60 self-end" /></> },
  { fundo: "#0B1026", texto: "#FFF3E0", claro: false, corpo: <><Capivara humor="comemorando" gorro className="w-72 max-w-full" /><h1 className="text-5xl font-extrabold tracking-tighter">Quatro revisões seguidas</h1><p className="text-xl">Sua capivara ganhou um gorro. Ela evolui quando você revisa o mês, não quando você gasta.</p></> },
];

export function Retrospectiva() {
  const router = useRouter();
  const reduzido = useReducedMotion();
  const { oculto, setOculto } = useLoja();
  const [i, setI] = useState(0);
  const [pausada, setPausada] = useState(false);
  const ultima = TELAS.length;
  const sair = useCallback(() => router.push("/demo"), [router]);
  const ir = useCallback((d: number) => setI((n) => Math.max(0, Math.min(ultima, n + d))), [ultima]);
  useEffect(() => {
    if (pausada || reduzido || i >= ultima) return;
    const t = setTimeout(() => ir(1), DURACAO);
    return () => clearTimeout(t);
  }, [i, pausada, reduzido, ir, ultima]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "ArrowRight") ir(1); else if (e.key === "ArrowLeft") ir(-1); else if (e.key === "Escape") sair(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [ir, sair]);
  const tela = TELAS[i];
  const claro = tela?.claro ?? true;
  return (
    <div className={`relative flex h-dvh flex-col overflow-hidden ${claro ? "em-tangerina" : ""}`} style={{ background: tela?.fundo ?? "#FF7A1A", color: tela?.texto ?? "#0B1026", transition: "background-color 240ms" }}>
      <div className="z-10 mx-auto w-full max-w-2xl px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: ultima + 1 }, (_, n) => <span key={n} className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: claro ? "rgb(11 16 38 / .28)" : "rgb(255 243 224 / .3)" }}><span className="block h-full bg-current" style={{ opacity: n <= i ? 1 : 0 }} /></span>)}
        </div>
        <div className="mt-1 flex items-center justify-between">
          <p className="font-bold" aria-live="polite"><span className="sr-only">Tela </span>{i + 1} de {ultima + 1}</p>
          <div className="flex">
            {!reduzido && i < ultima && <button type="button" className="grid size-11 place-items-center" aria-label={pausada ? "Continuar" : "Pausar"} onClick={() => setPausada(!pausada)}><Icone nome={pausada ? "tocar" : "pausa"} /></button>}
            <button type="button" className="grid size-11 place-items-center" aria-label="Ocultar valores" aria-pressed={oculto} onClick={() => setOculto(!oculto)}><Icone nome={oculto ? "olhoFechado" : "olho"} /></button>
            <button type="button" className="grid size-11 place-items-center" aria-label="Sair da retrospectiva" onClick={sair}><Icone nome="fechar" /></button>
          </div>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.22 }} className="mx-auto flex h-full max-w-2xl flex-col items-start justify-center gap-5 overflow-y-auto px-6 pb-10">
            {tela ? tela.corpo : <Compartilhar sair={sair} />}
          </motion.div>
        </AnimatePresence>
        <button type="button" aria-label="Voltar" disabled={i === 0} onClick={() => ir(-1)} className={`absolute inset-y-0 left-0 ${tela ? "w-1/3" : "w-10"}`} />
        {i < ultima && <button type="button" aria-label="Avançar" onClick={() => ir(1)} className="absolute inset-y-0 right-0 w-2/3" />}
      </div>
    </div>
  );
}

/** Imagem sem nenhum valor: só constância e proporção. Gerada no próprio aparelho. */
function Compartilhar({ sair }: { sair: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [falhou, setFalhou] = useState(false);
  const baixar = async () => {
    try {
      const svg = ref.current?.querySelector("svg");
      if (!svg) throw new Error("sem desenho");
      const copia = svg.cloneNode(true) as SVGSVGElement;
      copia.setAttribute("width", "850"); copia.setAttribute("height", "725");
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copia))}`;
      await img.decode();
      const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
      const g = c.getContext("2d");
      if (!g) throw new Error("sem canvas");
      const fonte = getComputedStyle(document.documentElement).getPropertyValue("--fonte-numero") || "sans-serif";
      g.fillStyle = "#FFF3E0"; g.fillRect(0, 0, 1080, 1350); g.drawImage(img, 90, 60);
      g.fillStyle = "#0B1026"; g.font = `800 96px ${fonte}`; g.fillText(`Meu ${MES}`, 90, 910);
      g.font = `700 50px ${fonte}`; g.fillText(`${dentro} de ${CATEGORIAS.length} limites respeitados`, 90, 1010); g.fillText("4 revisões seguidas", 90, 1085);
      g.fillText(marca.nome, 90, 1260);
      const a = document.createElement("a"); a.download = `retrospectiva-${MES}.png`; a.href = c.toDataURL("image/png"); a.click();
      setFalhou(false);
    } catch { setFalhou(true); }
  };
  return (
    <>
      <div ref={ref} className="placa w-full max-w-xs self-center rounded-[28px] p-5">
        <Capivara gorro className="w-full" />
        <h1 className="mt-2 text-4xl font-extrabold tracking-tighter">Meu {MES}</h1>
        <p className="mt-2 font-semibold">{dentro} de {CATEGORIAS.length} limites respeitados</p><p className="font-semibold">4 revisões seguidas</p>
        <p className="mt-4 font-numero text-xl font-extrabold tracking-tight">{marca.nome}</p>
      </div>
      <p className="self-center text-center font-semibold">Esta imagem não mostra nenhum valor.</p>
      <div className="z-10 flex flex-wrap justify-center gap-3 self-center">
        <button type="button" onClick={baixar} className="min-h-12 rounded-2xl bg-noite px-5 font-bold text-creme">Baixar imagem</button>
        <button type="button" onClick={sair} className="min-h-12 rounded-2xl border-2 border-noite px-5 font-bold">Ir para o início</button>
      </div>
      {falhou && <p role="alert" className="self-center font-semibold">Não deu para gerar a imagem neste navegador.</p>}
    </>
  );
}
