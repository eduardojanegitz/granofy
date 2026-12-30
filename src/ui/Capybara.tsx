import { useId } from "react";

export type Mood = "calm" | "watchful" | "celebrating" | "sleeping" | "thinking" | "welcome" | "no-data";

export const MOODS: Record<Mood, { name: string; when: string }> = {
  calm: { name: "Tranquila", when: "O mês está dentro do ritmo." },
  watchful: { name: "Atenta", when: "Um limite passou de 80% ou o mês está acelerado." },
  celebrating: { name: "Comemorando", when: "Você terminou uma revisão ou cumpriu um aporte." },
  sleeping: { name: "Dormindo", when: "Sem conexão. Nada acontece até a rede voltar." },
  thinking: { name: "Pensativa", when: "O app está carregando ou algo falhou." },
  "welcome": { name: "Boas-vindas", when: "Primeiro acesso e abertura da retrospectiva." },
  "no-data": { name: "Sem dados", when: "Ainda não há nada para mostrar na tela." },
};

const TILT: Record<Mood, string> = {
  calm: "rotate(0)", watchful: "translate(2 -8) rotate(-4)", celebrating: "translate(0 -5) rotate(-9)", sleeping: "translate(4 26) rotate(9)",
  thinking: "translate(-2 -3) rotate(-8)", "welcome": "translate(0 -4) rotate(-4)", "no-data": "translate(3 12) rotate(9)",
};

/** Desenho próprio em camadas: corpo, patas, lenço, cabeça, orelhas, olho, boca e acessórios. */
export function Capybara({ mood = "calm", hat = false, className = "", title }: { mood?: Mood; hat?: boolean; className?: string; title?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  const f = (n: string) => `url(#${u}${n})`;
  const eyesClosed = mood === "sleeping" || mood === "celebrating";
  return (
    <svg viewBox="0 0 340 290" className={`capi ${className}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${u}c`} x1="0.3" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#D08B55" /><stop offset="0.55" stopColor="#AD6A3D" /><stop offset="1" stopColor="#7C4529" /></linearGradient>
        <linearGradient id={`${u}h`} x1="0.4" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#DE9C64" /><stop offset="0.6" stopColor="#BC7746" /><stop offset="1" stopColor="#965832" /></linearGradient>
        <linearGradient id={`${u}m`} x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stopColor="#8A5034" stopOpacity="0" /><stop offset="0.6" stopColor="#754029" /></linearGradient>
        <linearGradient id={`${u}l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FF9A4A" /><stop offset="1" stopColor="#F0660A" /></linearGradient>
      </defs>
      <g className={mood === "celebrating" ? "celebrate" : undefined}>
        <g fill="#6A3A24"><rect x="68" y="214" width="34" height="56" rx="15" /><rect x="190" y="214" width="32" height="56" rx="15" /></g>
        <g className="breathe">
          <path d="M34 190C30 128 74 96 132 94c56-2 104 18 108 76 3 48-26 78-104 78C72 248 37 236 34 190Z" fill={f("c")} />
          <path d="M60 138c18-24 46-32 76-32" fill="none" stroke="#F0B988" strokeWidth="7" strokeLinecap="round" opacity=".45" />
          <path d="M92 236c-20-8-28-28-20-50" fill="none" stroke="#6A3A24" strokeWidth="5" strokeLinecap="round" opacity=".45" />
        </g>
        <g fill="#8A5030"><rect x="92" y="222" width="38" height="54" rx="17" />{mood !== "welcome" && <rect x="162" y="222" width="36" height="54" rx="17" />}</g>
        <path d="M150 158c20 26 58 34 92 18l-2 24c-32 16-76 8-98-20Z" fill={f("l")} />
        <path d="M168 184l-10 34 27-13 9 25 10-36Z" fill="#E45F06" />
        {mood === "welcome" && <g className="paw-wave"><path d="M206 200c18 8 40 2 62-14 12-8 24 6 14 18-20 24-52 36-80 28Z" fill="#9A5B37" /><path d="M280 186l8-6M285 194l9-3" stroke="#4A2417" strokeWidth="5" strokeLinecap="round" /></g>}
        <g transform={TILT[mood]} style={{ transformOrigin: "165px 150px" }}>
          <g className="ear"><path d="M176 62c-12-22 4-36 18-30 12 5 12 22 6 34Z" fill="#8A5030" /><path d="M184 56c-5-10 1-17 7-14 5 3 4 10 2 16Z" fill="#512B1C" /></g>
          <path d="M144 122C142 82 166 52 206 50c22-1 38 8 58 14 28 8 46 18 48 44 3 32-10 56-44 60-26 4-52 6-78 2-28-4-45-20-46-48Z" fill={f("h")} />
          <path d="M262 64c30 7 48 18 50 44 3 32-10 56-44 60-14-26-20-68-6-104Z" fill={f("m")} />
          <path d="M172 74c12-12 30-14 46-11" fill="none" stroke="#F6C799" strokeWidth="7" strokeLinecap="round" opacity=".55" />
          <g className="ear"><path d="M150 82c-20-14-12-36 4-36 15 0 22 14 22 28Z" fill="#A9683F" /><path d="M156 74c-10-8-6-18 2-18 7 0 10 7 10 14Z" fill="#5C3221" /></g>
          <g fill="#381B13"><ellipse cx="288" cy="88" rx="7" ry="5" transform="rotate(24 288 88)" /><ellipse cx="305" cy="100" rx="4" ry="6" transform="rotate(-16 305 100)" /></g>
          {eyesClosed ? (
            <path d={mood === "sleeping" ? "M208 98q12 10 25 1" : "M208 101q12-15 25 0"} fill="none" stroke="#2A130D" strokeWidth="6" strokeLinecap="round" />
          ) : (
            <g>
              <ellipse cx="221" cy="97" rx={mood === "watchful" ? 13 : 12} ry={mood === "watchful" ? 15 : 12} fill="#24100B" />
              <circle cx={mood === "thinking" ? 226 : 225} cy={mood === "thinking" ? 90 : mood === "no-data" ? 102 : mood === "calm" ? 95 : 92} r="4.2" fill="#FFF3E0" />
              {(mood === "calm" || mood === "no-data") && <g><path d="M206 94C206 76 236 76 236 94Q221 84 206 94Z" fill="#D08C57" /><path d="M208 93Q221 84 234 93" fill="none" stroke="#7A452B" strokeWidth="3.5" strokeLinecap="round" /></g>}
              {mood === "watchful" && <path d="M208 73q13-8 26-1" fill="none" stroke="#7A452B" strokeWidth="6" strokeLinecap="round" />}
              {mood === "thinking" && <path d="M208 78l25-9" stroke="#7A452B" strokeWidth="6" strokeLinecap="round" />}
              <g className="eyelid"><ellipse cx="221" cy="97" rx="15" ry="17" fill="#C5804E" /></g>
            </g>
          )}
          {mood === "celebrating" ? <path d="M254 136q22 6 44-8c0 22-34 34-44 8Z" fill="#4A1A14" /> : mood === "watchful" || mood === "thinking" ? <path d="M268 142q14 1 28-6" fill="none" stroke="#381B13" strokeWidth="5" strokeLinecap="round" /> : <path d="M250 134q22 16 50-4" fill="none" stroke="#381B13" strokeWidth="5" strokeLinecap="round" />}
          <path d="M296 108q2 12-1 20" fill="none" stroke="#381B13" strokeWidth="4" strokeLinecap="round" />
          {hat && <g><path d="M176 62C172 12 240 4 248 54Z" fill={f("l")} /><path d="M196 52c-2-16 4-26 12-30M222 48c2-12 0-20-6-27" fill="none" stroke="#D65805" strokeWidth="4" strokeLinecap="round" /><path d="M174 64q38-18 78-9" fill="none" stroke="#FFF3E0" strokeWidth="15" strokeLinecap="round" /><circle cx="208" cy="17" r="12" fill="#FFF3E0" /></g>}
        </g>
      </g>
      {mood === "sleeping" && <g className="zzz" fill="none" stroke="#B4BDDF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"><path d="M262 54h20l-20 22h20" /><path d="M296 20h14l-14 16h14" /></g>}
      {mood === "thinking" && <g fill="#B4BDDF"><circle cx="276" cy="42" r="6" /><circle cx="294" cy="24" r="9" /><circle cx="319" cy="9" r="6" /></g>}
      {mood === "celebrating" && <g strokeWidth="8" strokeLinecap="round"><path d="M60 52l-10-14M110 34V16M300 34l12-14" stroke="#FF7A1A" /><path d="M84 66l-16 2M136 52l8-16M322 62l10-2" stroke="#FFF3E0" /></g>}
      {mood === "no-data" && <g><path d="M236 226h88l-10 48q-34 10-68 0Z" fill="#DCC7A3" /><ellipse cx="280" cy="226" rx="44" ry="11" fill="#6B5638" /><ellipse cx="280" cy="226" rx="44" ry="11" fill="none" stroke="#FFF3E0" strokeWidth="7" /></g>}
    </svg>
  );
}
