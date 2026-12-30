"use client";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Capybara, MOODS, type Mood } from "./Capybara";

const HEIGHT = 236;
const BACKGROUND = 16;
const COLUMN = 150;

/** O nível da água é a parte do limite que ainda está livre. A régua ao lado dá a escala. */
export function RiverScene({ free, mood }: { free: number; mood: Mood }) {
  const reduced = useReducedMotion();
  const [taps, setTaps] = useState(0);
  const level = Math.max(0, Math.min(1, free));
  const water = BACKGROUND + level * COLUMN;
  const buoy = Math.max(0, water - 74);
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 60, damping: 14 };
  return (
    <div className="relative overflow-hidden rounded-t-[28px] bg-raised" style={{ height: HEIGHT }}>
      <svg className="absolute inset-0 size-full" preserveAspectRatio="xMidYMax slice" viewBox="0 0 400 236" aria-hidden>
        <path d="M0 150c60-46 118-46 178-8s140 30 222-18v112H0Z" fill="#1A2350" />
        <g stroke="#3C4A8C" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M30 214c0-40-6-60-14-76M44 214c0-30 4-50 14-64M372 214c0-44 6-62 12-78" /></g>
      </svg>
      <div className="absolute right-4 top-4 size-10 rounded-full bg-cream" aria-hidden />
      <motion.div className="absolute bottom-1 left-1/2 w-[236px]" style={{ x: "-50%" }} initial={false} animate={{ y: -buoy }} transition={spring}>
        <motion.button type="button" key={taps} className="block w-full" onClick={() => setTaps((n) => n + 1)} aria-label={`Capivara ${MOODS[mood].name.toLowerCase()}. ${MOODS[mood].when}`}
          initial={taps && !reduced ? { rotate: -5, y: -10 } : false} animate={{ rotate: 0, y: 0 }} transition={{ type: "spring", stiffness: 320, damping: 9 }}>
          <Capybara mood={mood} className="w-full" />
        </motion.button>
      </motion.div>
      <motion.div className="pointer-events-none absolute inset-x-0 bottom-0 origin-bottom" style={{ height: HEIGHT }} initial={false} animate={{ y: HEIGHT - water }} transition={spring} aria-hidden>
        <svg className="wave absolute -top-2 left-0 h-3 w-[calc(100%+240px)]" preserveAspectRatio="none"><defs><pattern id="waves" width="120" height="12" patternUnits="userSpaceOnUse"><path d="M0 7q30-10 60 0t60 0v6H0Z" fill="#3C52A8" /></pattern></defs><rect width="100%" height="12" fill="url(#waves)" /></svg>
        <div className="h-full bg-water opacity-90" />
      </motion.div>
      <div className="absolute bottom-0 left-3 w-14 text-xs font-bold" aria-hidden style={{ height: HEIGHT }}>
        {[1, 0.5, 0].map((p) => (
          <div key={p} className="absolute left-0 flex translate-y-1/2 items-center gap-1.5" style={{ bottom: BACKGROUND + p * COLUMN }}><span className="h-[3px] w-3 rounded bg-cream" />{p * 100}%</div>
        ))}
        <div className="absolute left-0 w-[3px] rounded bg-cream" style={{ bottom: BACKGROUND, height: COLUMN }} />
      </div>
      <p className="sr-only">{Math.round(level * 100)}% do limite do mês ainda está livre.</p>
    </div>
  );
}
