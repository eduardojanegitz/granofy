import type { Metadata } from "next";
import { Capybara, MOODS, type Mood } from "@/ui/Capybara";

export const metadata: Metadata = { title: "Mascote" };

export default function Mascot() {
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight">A capivara</h1>
      <p className="mt-2 max-w-[60ch] text-mist">Sete estados, com olhos, orelhas, corpo e acessórios em camadas separadas. Esta página existe só para você avaliar o desenho.</p>
      <ul className="mt-8 grid grid-cols-1 gap-x-8 gap-y-10 min-[520px]:grid-cols-2 xl:grid-cols-3">
        {(Object.keys(MOODS) as Mood[]).map((h) => (
          <li key={h}>
            <Capybara mood={h} className="w-full max-w-72" />
            <h2 className="mt-2 text-2xl font-bold">{MOODS[h].name}</h2>
            <p className="text-mist">{MOODS[h].when}</p>
          </li>
        ))}
        <li className="plate on-cream rounded-[28px] p-5">
          <Capybara mood="calm" hat className="w-full max-w-72" />
          <h2 className="mt-2 text-2xl font-bold">Com acessório</h2>
          <p>Exemplo de evolução: o gorro chega depois de quatro revisões semanais.</p>
        </li>
      </ul>
    </div>
  );
}
